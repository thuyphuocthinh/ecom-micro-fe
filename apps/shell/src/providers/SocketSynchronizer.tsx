import { useSupportSocketHandlers } from "@/features/support/hooks/useSupportSocketHandlers.ts";

export function SocketSynchronizer() {
  useSupportSocketHandlers();
  return null;
}
