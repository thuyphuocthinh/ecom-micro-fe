import { io, type Socket } from "socket.io-client";
import { api, session } from "@ecom/api";
import { SOCKET_EVENT, SOCKET_NAMESPACE } from "@/constants/socket.ts";
import { createLogger } from "@/utils/logger.ts";

export type SocketConnectionStatus =
  "idle" | "connecting" | "connected" | "reconnecting" | "disconnected";

export interface SocketSnapshot {
  socket: Socket | null;
  status: SocketConnectionStatus;
  isReady: boolean;
}

const HEARTBEAT_INTERVAL_MS = 60_000;
const DEFERRED_DISCONNECT_MS = 100;
const MAX_AUTH_REFRESH_RETRIES = 3;

const IDLE_SNAPSHOT: SocketSnapshot = Object.freeze({
  socket: null,
  status: "idle",
  isReady: false,
});

const logger = createLogger("Socket");

export interface SocketClientDeps {
  createSocket?: () => Socket;
  getAccessToken?: () => string | null;
  getRefreshToken?: () => string | null;
  refreshSession?: () => Promise<boolean>;
  notifyExpired?: () => void;
}

export function createSocketClient(deps: SocketClientDeps = {}) {
  const getAccessToken =
    deps.getAccessToken ?? (() => session.getAccessToken());
  const getRefreshToken =
    deps.getRefreshToken ?? (() => session.getRefreshToken());
  const refreshSession = deps.refreshSession ?? (() => api.refreshSession());
  const notifyExpired = deps.notifyExpired ?? (() => session.notifyExpired());

  let socket: Socket | null = null;
  let snapshot: SocketSnapshot = IDLE_SNAPSHOT;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let pendingDisconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let isRefreshingToken = false;
  let authRefreshAttempts = 0;
  let forcedLogout = false;

  const listeners = new Set<() => void>();

  function emitSnapshot(next: SocketSnapshot): void {
    if (
      snapshot.socket === next.socket &&
      snapshot.status === next.status &&
      snapshot.isReady === next.isReady
    ) {
      return;
    }
    snapshot = next;
    for (const listener of listeners) {
      listener();
    }
  }

  function stopHeartbeat(): void {
    if (heartbeatTimer !== null) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function startHeartbeat(client: Socket): void {
    stopHeartbeat();
    heartbeatTimer = setInterval(() => {
      if (client.connected) {
        client.emit(SOCKET_EVENT.HEARTBEAT);
      }
    }, HEARTBEAT_INTERVAL_MS);
  }

  async function reconnectWithFreshToken(client: Socket): Promise<void> {
    if (
      forcedLogout ||
      isRefreshingToken ||
      !getRefreshToken() ||
      authRefreshAttempts >= MAX_AUTH_REFRESH_RETRIES
    ) {
      if (authRefreshAttempts >= MAX_AUTH_REFRESH_RETRIES) {
        logger.warn(
          `stopped token refresh retry after ${MAX_AUTH_REFRESH_RETRIES} attempts`,
        );
      }
      return;
    }

    isRefreshingToken = true;
    authRefreshAttempts += 1;
    logger.info(`refreshing access token (attempt #${authRefreshAttempts})...`);
    try {
      const ok = await refreshSession();
      if (ok && socket === client && !forcedLogout) {
        logger.info("token refreshed -> reconnecting...");
        emitSnapshot({
          socket: client,
          status: "reconnecting",
          isReady: false,
        });
        client.connect();
      }
    } finally {
      isRefreshingToken = false;
    }
  }

  function ensureSocket(): Socket {
    if (socket) return socket;

    const client =
      deps.createSocket?.() ??
      io(SOCKET_NAMESPACE, {
        autoConnect: false,
        auth: (cb) => cb({ token: getAccessToken() }),
        transports: ["websocket"],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1_000,
        reconnectionDelayMax: 15_000,
        randomizationFactor: 0.5,
      });

    client.on(SOCKET_EVENT.CONNECT, () => {
      authRefreshAttempts = 0;
      logger.info(`connected (id=${client.id ?? "unknown"})`);
      emitSnapshot({
        socket: client,
        status: "connected",
        isReady: snapshot.socket === client ? snapshot.isReady : false,
      });
    });

    client.on(SOCKET_EVENT.READY, () => {
      authRefreshAttempts = 0;
      logger.info("ready (authenticated & rooms joined)");
      startHeartbeat(client);
      emitSnapshot({ socket: client, status: "connected", isReady: true });
    });

    client.on(SOCKET_EVENT.DISCONNECT, (reason) => {
      stopHeartbeat();
      logger.warn(`disconnected (reason=${String(reason)})`);

      const nextStatus: SocketConnectionStatus =
        reason === "io client disconnect" ? "idle" : "disconnected";
      emitSnapshot({
        socket: reason === "io client disconnect" ? null : client,
        status: nextStatus,
        isReady: false,
      });

      if (reason === "io server disconnect" && !forcedLogout) {
        void reconnectWithFreshToken(client);
      }
    });

    client.on(SOCKET_EVENT.CONNECT_ERROR, (error) => {
      logger.warn(`connect_error: ${error.message}`);
      emitSnapshot({ socket: client, status: "reconnecting", isReady: false });
    });

    client.on(SOCKET_EVENT.FORCE_LOGOUT, () => {
      logger.warn("force_logout received -> disconnecting");
      forcedLogout = true;
      performDisconnect();
      notifyExpired();
    });

    // Manager-level reconnection events
    client.io?.on("reconnect_attempt", (attempt) => {
      logger.info(`reconnecting (attempt #${attempt})...`);
      emitSnapshot({ socket: client, status: "reconnecting", isReady: false });
    });

    client.io?.on("reconnect", (attempt) => {
      logger.info(`reconnected (after ${attempt} attempts)`);
    });

    client.io?.on("reconnect_error", (error) => {
      logger.warn(`reconnect_error: ${error.message}`);
    });

    client.io?.on("reconnect_failed", () => {
      logger.error("reconnect_failed");
      emitSnapshot({ socket: client, status: "disconnected", isReady: false });
    });

    socket = client;
    return client;
  }

  function performDisconnect(): void {
    if (pendingDisconnectTimer !== null) {
      clearTimeout(pendingDisconnectTimer);
      pendingDisconnectTimer = null;
    }
    stopHeartbeat();
    if (socket) {
      if (socket.connected || socket.active) {
        logger.info("disconnecting...");
        socket.disconnect();
      }
    }
    emitSnapshot(IDLE_SNAPSHOT);
  }

  function connect(): void {
    if (pendingDisconnectTimer !== null) {
      clearTimeout(pendingDisconnectTimer);
      pendingDisconnectTimer = null;
    }

    forcedLogout = false;
    const client = ensureSocket();
    if (client.connected || client.active) {
      return;
    }

    authRefreshAttempts = 0;
    logger.info(`connecting to ${SOCKET_NAMESPACE}...`);
    emitSnapshot({ socket: client, status: "connecting", isReady: false });
    client.connect();
  }

  function disconnect(immediate = false): void {
    if (immediate) {
      performDisconnect();
      return;
    }

    if (pendingDisconnectTimer !== null) {
      clearTimeout(pendingDisconnectTimer);
    }
    // Deferred disconnect avoids tearing down the live WebSocket during React StrictMode double-mount
    pendingDisconnectTimer = setTimeout(() => {
      pendingDisconnectTimer = null;
      performDisconnect();
    }, DEFERRED_DISCONNECT_MS);
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function getSnapshot(): SocketSnapshot {
    return snapshot;
  }

  return {
    connect,
    disconnect,
    subscribe,
    getSnapshot,
  };
}

export const socketClient = createSocketClient();
