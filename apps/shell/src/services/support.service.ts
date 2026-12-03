import { api, createIdempotencyKey, type ApiResult } from "@ecom/api";
import type {
  CreateSupportTicketPayload,
  SupportTicketDetail,
  SupportTicketStatus,
  SupportTicketSummary,
} from "@/types";

export type {
  CreateSupportTicketPayload,
  SupportTicketDetail,
  SupportTicketStatus,
  SupportTicketSummary,
} from "@/types";

const SUPPORT_ROUTES = {
  TICKETS: "/support/tickets",
  TICKET_DETAIL: "/support/tickets/{id}",
  TICKET_MESSAGES: "/support/tickets/{id}/messages",
} as const;

export const supportService = {
  createTicket(
    payload: CreateSupportTicketPayload,
  ): Promise<ApiResult<SupportTicketDetail>> {
    return api.post(SUPPORT_ROUTES.TICKETS, {
      body: payload,
      idempotencyKey: createIdempotencyKey(),
    });
  },

  listMyTickets(params?: {
    status?: SupportTicketStatus;
    page?: number;
    limit?: number;
  }): Promise<ApiResult<SupportTicketSummary[]>> {
    return api.get(SUPPORT_ROUTES.TICKETS, {
      query: {
        status: params?.status,
        page: params?.page ?? 1,
        limit: params?.limit ?? 10,
      },
    });
  },

  getTicketDetail(id: string): Promise<ApiResult<SupportTicketDetail>> {
    return api.get(SUPPORT_ROUTES.TICKET_DETAIL, {
      params: { id },
    });
  },

  replyTicket(
    id: string,
    payload: { body: string; attachments?: string[] },
  ): Promise<ApiResult<SupportTicketDetail>> {
    return api.post(SUPPORT_ROUTES.TICKET_MESSAGES, {
      params: { id },
      body: {
        body: payload.body,
        ...(payload.attachments?.length
          ? { attachments: payload.attachments }
          : {}),
      },
      idempotencyKey: createIdempotencyKey(),
    });
  },
};
