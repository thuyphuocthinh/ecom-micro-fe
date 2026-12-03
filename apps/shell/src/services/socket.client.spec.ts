import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Socket } from "socket.io-client";
import { SOCKET_EVENT } from "@/constants/socket.ts";
import { createSocketClient } from "./socket.client.ts";

function createFakeSocket() {
  const socketHandlers = new Map<string, Set<(...args: unknown[]) => void>>();
  const ioHandlers = new Map<string, Set<(...args: unknown[]) => void>>();

  const fake = {
    id: "sock-1",
    connected: false,
    active: false,
    connect: vi.fn(function (this: typeof fake) {
      this.active = true;
      return this;
    }),
    disconnect: vi.fn(function (this: typeof fake) {
      this.connected = false;
      this.active = false;
      return this;
    }),
    emit: vi.fn(),
    on: vi.fn((event: string, fn: (...args: unknown[]) => void) => {
      if (!socketHandlers.has(event)) socketHandlers.set(event, new Set());
      socketHandlers.get(event)!.add(fn);
      return fake;
    }),
    io: {
      on: vi.fn((event: string, fn: (...args: unknown[]) => void) => {
        if (!ioHandlers.has(event)) ioHandlers.set(event, new Set());
        ioHandlers.get(event)!.add(fn);
      }),
    },
    trigger(event: string, ...args: unknown[]) {
      if (event === SOCKET_EVENT.CONNECT) {
        fake.connected = true;
        fake.active = true;
      }
      if (event === SOCKET_EVENT.DISCONNECT) {
        fake.connected = false;
      }
      for (const fn of socketHandlers.get(event) ?? []) {
        fn(...args);
      }
    },
    triggerIo(event: string, ...args: unknown[]) {
      for (const fn of ioHandlers.get(event) ?? []) {
        fn(...args);
      }
    },
  };

  return fake;
}

describe("createSocketClient (Storefront)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("keeps a single live connection across React StrictMode deferred disconnect + remount", () => {
    const fake = createFakeSocket();
    const createSocket = vi.fn(() => fake as unknown as Socket);
    const client = createSocketClient({ createSocket });

    client.connect();
    expect(createSocket).toHaveBeenCalledTimes(1);
    expect(fake.connect).toHaveBeenCalledTimes(1);
    expect(client.getSnapshot().status).toBe("connecting");

    // Simulate StrictMode cleanup followed immediately by remount
    client.disconnect(false);
    client.connect();
    vi.advanceTimersByTime(200);

    expect(fake.disconnect).not.toHaveBeenCalled();
    expect(createSocket).toHaveBeenCalledTimes(1);
    expect(fake.connect).toHaveBeenCalledTimes(1);

    // Real logout disconnects immediately
    client.disconnect(true);
    expect(fake.disconnect).toHaveBeenCalledTimes(1);
    expect(client.getSnapshot().status).toBe("idle");
  });

  it("tracks ready, reconnect_attempt, token refresh on server kick, and blocks refresh after force_logout", async () => {
    const fake = createFakeSocket();
    const refreshSession = vi.fn().mockResolvedValue(true);
    const notifyExpired = vi.fn();

    const client = createSocketClient({
      createSocket: () => fake as unknown as Socket,
      getRefreshToken: () => "rt_valid",
      refreshSession,
      notifyExpired,
    });

    client.connect();
    fake.trigger(SOCKET_EVENT.CONNECT);
    fake.trigger(SOCKET_EVENT.READY);
    expect(client.getSnapshot()).toMatchObject({
      status: "connected",
      isReady: true,
    });

    // Heartbeat runs only while connected
    vi.advanceTimersByTime(60_000);
    expect(fake.emit).toHaveBeenCalledWith(SOCKET_EVENT.HEARTBEAT);

    // Manager retry updates status to reconnecting
    fake.triggerIo("reconnect_attempt", 2);
    expect(client.getSnapshot()).toMatchObject({
      status: "reconnecting",
      isReady: false,
    });

    // Server kick triggers token refresh + reconnect
    fake.trigger(SOCKET_EVENT.DISCONNECT, "io server disconnect");
    await Promise.resolve();
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(fake.connect).toHaveBeenCalledTimes(2);

    // Force logout notifies expiry and prevents any subsequent refresh
    fake.trigger(SOCKET_EVENT.FORCE_LOGOUT);
    fake.trigger(SOCKET_EVENT.DISCONNECT, "io server disconnect");
    await Promise.resolve();
    expect(notifyExpired).toHaveBeenCalledTimes(1);
    expect(refreshSession).toHaveBeenCalledTimes(1);
  });
});
