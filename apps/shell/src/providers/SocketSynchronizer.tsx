import { useSupportSocketHandlers } from "@/features/support/hooks/useSupportSocketHandlers.ts";
import { useNotificationSocketHandlers } from "@/features/notifications";
import { router } from "@/router.tsx";

export function SocketSynchronizer() {
  useSupportSocketHandlers();
  useNotificationSocketHandlers({
    onNavigate: (route) => {
      void router.navigate(route);
    },
  });
  return null;
}
