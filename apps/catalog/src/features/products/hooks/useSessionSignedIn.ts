import { useSyncExternalStore } from "react";
import { hasActiveSession, session } from "@ecom/api";

const subscribe = session.subscribe;
const getSnapshot = () => hasActiveSession();

export function useSessionSignedIn(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
