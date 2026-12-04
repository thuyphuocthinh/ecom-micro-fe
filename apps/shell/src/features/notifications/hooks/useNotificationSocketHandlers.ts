import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { REALTIME_TOASTER_ID } from "@/components/ToastHost.tsx";
import { queryKeys } from "@/constants/queryKeys.ts";
import {
  SOCKET_EVENT,
  type NotificationNewWsPayload,
  type NotificationReadAllWsPayload,
  type NotificationReadWsPayload,
  type WsEnvelope,
} from "@/constants/socket.ts";
import { useSocket } from "@/providers/socket-context.ts";
import { NOTIFICATION_TARGET_VIEW_MATCHERS } from "../constants/notification.constants.ts";
import { formatNotificationCopy } from "../utils/formatNotificationCopy.ts";
import { resolveStorefrontNotificationRoute } from "../utils/resolveNotificationRoute.ts";
import {
  applyNotificationReadAllToCache,
  applyNotificationReadToCache,
  invalidateNotificationDomain,
  prependNotificationToCache,
} from "../utils/notification-cache.ts";

export interface NotificationSocketOptions {
  getPathname?: () => string;
  onNavigate?: (route: string) => void;
}

export function useNotificationSocketHandlers(
  options: NotificationSocketOptions = {},
): void {
  const { socket, isReady } = useSocket();
  const queryClient = useQueryClient();

  const getPathnameRef = useRef(
    options.getPathname ??
      (() =>
        typeof window !== "undefined"
          ? `${window.location.pathname}${window.location.search}`
          : ""),
  );
  const onNavigateRef = useRef(
    options.onNavigate ??
      ((route: string) => {
        if (typeof window !== "undefined") window.location.assign(route);
      }),
  );

  useEffect(() => {
    if (options.getPathname) getPathnameRef.current = options.getPathname;
    if (options.onNavigate) onNavigateRef.current = options.onNavigate;
  }, [options.getPathname, options.onNavigate]);

  useEffect(() => {
    if (!socket || !isReady) return;

    const onNotificationNew = ({
      data,
    }: WsEnvelope<NotificationNewWsPayload>) => {
      const notification = data?.notification;
      if (!notification || notification.scope !== "CUSTOMER") return;

      const inserted = prependNotificationToCache(queryClient, notification);
      invalidateNotificationDomain(queryClient, notification);

      const isViewing =
        NOTIFICATION_TARGET_VIEW_MATCHERS[notification.targetType]?.(
          getPathnameRef.current(),
          notification,
        ) ?? false;
      if (!inserted || isViewing) return;

      const copy = formatNotificationCopy(notification);
      const route = resolveStorefrontNotificationRoute(notification);
      toast.info(copy.title, {
        toasterId: REALTIME_TOASTER_ID,
        description: copy.body,
        action: {
          label: "Xem",
          onClick: () => onNavigateRef.current(route),
        },
      });
    };

    const onNotificationRead = ({
      data,
    }: WsEnvelope<NotificationReadWsPayload>) => {
      if (data?.scope === "CUSTOMER") {
        applyNotificationReadToCache(queryClient, data);
      }
    };

    const onNotificationReadAll = ({
      data,
    }: WsEnvelope<NotificationReadAllWsPayload>) => {
      if (data?.scope !== "CUSTOMER") return;
      applyNotificationReadAllToCache(queryClient, data);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.lists(),
      });
    };

    const onReconnect = () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.notifications.all,
      });
    };

    socket.on(SOCKET_EVENT.NOTIFICATION_NEW, onNotificationNew);
    socket.on(SOCKET_EVENT.NOTIFICATION_READ, onNotificationRead);
    socket.on(SOCKET_EVENT.NOTIFICATION_READ_ALL, onNotificationReadAll);
    socket.io.on("reconnect", onReconnect);

    return () => {
      socket.off(SOCKET_EVENT.NOTIFICATION_NEW, onNotificationNew);
      socket.off(SOCKET_EVENT.NOTIFICATION_READ, onNotificationRead);
      socket.off(SOCKET_EVENT.NOTIFICATION_READ_ALL, onNotificationReadAll);
      socket.io.off("reconnect", onReconnect);
    };
  }, [socket, isReady, queryClient]);
}
