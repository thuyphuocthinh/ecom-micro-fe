import {
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAuth } from "@/features/auth";
import { socketClient } from "@/services/socket.client.ts";
import { SocketContext, type SocketContextValue } from "./socket-context.ts";
import { SocketSynchronizer } from "./SocketSynchronizer.tsx";

export function SocketProvider({ children }: { children: ReactNode }) {
  const { status: authStatus } = useAuth();
  const isAuthenticated = authStatus === "signedIn";

  const snapshot = useSyncExternalStore(
    socketClient.subscribe,
    socketClient.getSnapshot,
  );

  useEffect(() => {
    if (isAuthenticated) {
      socketClient.connect();
      return () => {
        socketClient.disconnect(false);
      };
    }

    socketClient.disconnect(true);
  }, [isAuthenticated]);

  const value = useMemo<SocketContextValue>(
    () =>
      isAuthenticated
        ? snapshot
        : { socket: null, status: "idle", isReady: false },
    [isAuthenticated, snapshot],
  );

  return (
    <SocketContext.Provider value={value}>
      <SocketSynchronizer />
      {children}
    </SocketContext.Provider>
  );
}
