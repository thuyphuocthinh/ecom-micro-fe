export type SupportTicketCategory =
  "ORDER_ISSUE" | "RETURN_REFUND" | "PAYMENT" | "PRODUCT_INQUIRY" | "OTHER";

export type SupportTicketPriority = "NORMAL" | "HIGH" | "URGENT";

export type SupportTicketStatus =
  "OPEN" | "IN_PROGRESS" | "WAITING_CUSTOMER" | "RESOLVED" | "CLOSED";

export type SupportSenderType = "CUSTOMER" | "STAFF" | "SYSTEM";

export interface SupportParticipant {
  id: string;
  displayName: string | null;
  email: string | null;
}

export interface SupportTicketMessage {
  id: string;
  senderType: SupportSenderType;
  senderId: string | null;
  senderName: string;
  body: string;
  attachments?: string[];
  isInternal?: boolean;
  createdAt: string;
}

export interface SupportTicketSummary {
  id: string;
  ticketCode: string;
  orderId: string | null;
  aiSessionId: string | null;
  subject: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  version: number;
  aiHandoverSummary: string | null;
  customer: SupportParticipant;
  assignedTo: SupportParticipant | null;
  messageCount: number;
  lastRepliedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicketDetail extends SupportTicketSummary {
  messages: SupportTicketMessage[];
}

export interface CreateSupportTicketPayload {
  subject: string;
  description: string;
  category?: SupportTicketCategory;
  orderId?: string;
  aiSessionId?: string;
  transcript?: Array<{ role: "user" | "assistant"; content: string }>;
  attachments?: string[];
}
