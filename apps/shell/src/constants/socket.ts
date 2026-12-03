import type {
  SupportTicketMessage,
  SupportTicketPriority,
  SupportTicketStatus,
} from "@/types";

export const SOCKET_NAMESPACE = "/realtime";

export const SOCKET_EVENT = {
  CONNECT: "connect",
  DISCONNECT: "disconnect",
  CONNECT_ERROR: "connect_error",
  READY: "system:ready",
  HEARTBEAT: "system:heartbeat",
  FORCE_LOGOUT: "system:force_logout",

  SUPPORT_MESSAGE_NEW: "support:message:new",
  SUPPORT_TICKET_UPDATED: "support:ticket:updated",
  SUPPORT_TICKET_CREATED: "support:ticket:created",
  SUPPORT_COUNTS_CHANGED: "support:counts:changed",
} as const;

export interface WsEnvelope<T> {
  event: string;
  data: T;
  timestamp: string;
  traceId: string;
}

export interface SupportMessageNewPayload {
  ticketId: string;
  version: number;
  status: SupportTicketStatus;
  message: SupportTicketMessage;
}

export interface SupportTicketUpdatedPayload {
  ticketId: string;
  version: number;
  status: SupportTicketStatus;
  priority: SupportTicketPriority;
  assignedToId: string | null;
}

export interface SupportTicketCreatedPayload {
  ticketId: string;
  ticketCode: string;
}

export interface SupportCountsChangedPayload {
  reason: "CREATED" | "REPLIED" | "UPDATED";
}
