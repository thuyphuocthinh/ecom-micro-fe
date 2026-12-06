import type {
  CreateReviewInput,
  CreateReviewResponse,
  MarkAllNotificationsReadResponse,
  MarkNotificationReadResponse,
  NotificationCategory,
  NotificationItem,
  NotificationUnreadCountResponse,
  OrderReviewStatusResponse,
  ProductReviewsResponse,
  ReviewSortOption,
} from "@ecom/types";
import type { components, operations } from "./generated/schema";

export type ProductSortOptionDto =
  "newest" | "price_asc" | "price_desc" | "rating_desc" | "relevance";

type GeneratedGetProductsOp = operations["ProductController_getProducts"];
type GeneratedGetFacetsOp = operations["ProductController_getFacets"];

export type SupportTicketCategoryDto =
  "ORDER_ISSUE" | "RETURN_REFUND" | "PAYMENT" | "PRODUCT_INQUIRY" | "OTHER";

export type SupportTicketPriorityDto = "NORMAL" | "HIGH" | "URGENT";

export type SupportTicketStatusDto =
  "OPEN" | "IN_PROGRESS" | "WAITING_CUSTOMER" | "RESOLVED" | "CLOSED";

export type SupportSenderTypeDto = "CUSTOMER" | "STAFF" | "SYSTEM";

export interface SupportParticipantDto {
  id: string;
  displayName: string | null;
  email: string | null;
}

export interface SupportTicketMessageDto {
  id: string;
  senderType: SupportSenderTypeDto;
  senderId: string | null;
  senderName: string;
  body: string;
  attachments?: string[];
  isInternal?: boolean;
  createdAt: string;
}

export interface SupportTicketSummaryDto {
  id: string;
  ticketCode: string;
  orderId: string | null;
  aiSessionId: string | null;
  subject: string;
  category: SupportTicketCategoryDto;
  priority: SupportTicketPriorityDto;
  status: SupportTicketStatusDto;
  version: number;
  aiHandoverSummary: string | null;
  customer: SupportParticipantDto;
  assignedTo: SupportParticipantDto | null;
  messageCount: number;
  lastRepliedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicketDetailDto extends SupportTicketSummaryDto {
  messages: SupportTicketMessageDto[];
}

export interface CreateSupportTicketBodyDto {
  subject: string;
  description: string;
  category?: SupportTicketCategoryDto;
  orderId?: string;
  aiSessionId?: string;
  transcript?: Array<{ role: "user" | "assistant"; content: string }>;
  attachments?: string[];
}

export interface AiStopBodyDto {
  sessionId: string;
  messageId: string;
}

export interface AiStopResponseDto {
  stopped: boolean;
  sessionId?: string;
  messageId?: string;
}

export interface AiUploadedImageDto {
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export type AiChatSessionScopeDto = "CUSTOMER" | "ADMIN";

export interface AiChatSessionSummaryDto {
  id: string;
  scope: AiChatSessionScopeDto;
  domain: string | null;
  title: string;
  lastMessagePreview: string | null;
  messageCount: number;
  lastActiveAt: string;
  createdAt: string;
}

/**
 * Strongly-typed Storefront API paths extending OpenAPI generated schema
 * (mirrors Admin's `AdminPaths` pattern so services never need `as unknown` casts).
 */
export interface StorefrontPaths {
  // ── Customer Support & Escalation Tickets ──────────────────────────────
  "/api/v1/support/tickets": {
    get: {
      parameters: {
        query?: {
          status?: SupportTicketStatusDto;
          page?: number;
          limit?: number;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": SupportTicketSummaryDto[];
          };
        };
      };
    };
    post: {
      requestBody: {
        content: {
          "application/json": CreateSupportTicketBodyDto;
        };
      };
      responses: {
        201: {
          content: {
            "application/json": SupportTicketDetailDto;
          };
        };
      };
    };
  };

  "/api/v1/support/tickets/{id}": {
    parameters: { path: { id: string } };
    get: {
      parameters: { path: { id: string } };
      responses: {
        200: {
          content: {
            "application/json": SupportTicketDetailDto;
          };
        };
      };
    };
  };

  "/api/v1/support/tickets/{id}/messages": {
    parameters: { path: { id: string } };
    post: {
      parameters: { path: { id: string } };
      requestBody: {
        content: {
          "application/json": { body: string; attachments?: string[] };
        };
      };
      responses: {
        201: {
          content: {
            "application/json": SupportTicketDetailDto;
          };
        };
      };
    };
  };

  "/api/v1/uploads/images": {
    post: {
      parameters: {
        query?: {
          folder?: "ai-chat" | "support-tickets";
        };
      };
      requestBody: {
        content: {
          "multipart/form-data": FormData;
        };
      };
      responses: {
        201: {
          content: {
            "application/json": AiUploadedImageDto;
          };
        };
      };
    };
  };

  // ── AI Assistant ───────────────────────────────────────────────────────
  "/api/v1/ai/stop": {
    post: {
      requestBody: {
        content: {
          "application/json": AiStopBodyDto;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": AiStopResponseDto;
          };
        };
      };
    };
  };

  "/api/v1/ai/guest/stop": {
    post: {
      requestBody: {
        content: {
          "application/json": AiStopBodyDto;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": AiStopResponseDto;
          };
        };
      };
    };
  };

  "/api/v1/ai/history": {
    get: {
      parameters: {
        query: {
          sessionId: string;
          limit?: number;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": unknown;
          };
        };
      };
    };
  };

  "/api/v1/ai/sessions": {
    get: {
      parameters: {
        query?: {
          q?: string;
          page?: number;
          limit?: number;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": AiChatSessionSummaryDto[];
          };
        };
      };
    };
  };

  "/api/v1/ai/sessions/{sessionId}": {
    parameters: { path: { sessionId: string } };
    patch: {
      parameters: { path: { sessionId: string } };
      requestBody: {
        content: {
          "application/json": { title: string };
        };
      };
      responses: {
        200: {
          content: {
            "application/json": AiChatSessionSummaryDto;
          };
        };
      };
    };
    delete: {
      parameters: { path: { sessionId: string } };
      responses: {
        204: {
          content?: never;
        };
      };
    };
  };

  "/api/v1/ai/images": {
    post: {
      requestBody: {
        content: {
          "multipart/form-data": FormData;
        };
      };
      responses: {
        201: {
          content: {
            "application/json": AiUploadedImageDto;
          };
        };
      };
    };
  };

  // ── Notifications ──────────────────────────────────────────────────────
  "/api/v1/notifications": {
    get: {
      parameters: {
        query?: {
          cursor?: string;
          limit?: number;
          category?: NotificationCategory;
          unreadOnly?: boolean;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": NotificationItem[];
          };
        };
      };
    };
  };

  "/api/v1/notifications/unread-count": {
    get: {
      responses: {
        200: {
          content: {
            "application/json": NotificationUnreadCountResponse;
          };
        };
      };
    };
  };

  "/api/v1/notifications/{id}/read": {
    parameters: { path: { id: string } };
    patch: {
      parameters: { path: { id: string } };
      responses: {
        200: {
          content: {
            "application/json": MarkNotificationReadResponse;
          };
        };
      };
    };
  };

  "/api/v1/notifications/read-all": {
    post: {
      requestBody: {
        content: {
          "application/json": { category?: NotificationCategory };
        };
      };
      responses: {
        200: {
          content: {
            "application/json": MarkAllNotificationsReadResponse;
          };
        };
      };
    };
  };

  // ── Catalog Search Extensions (minRating & rating_desc) ────────────────
  "/api/v1/catalog/products": {
    get: Omit<GeneratedGetProductsOp, "parameters"> & {
      parameters: {
        query?: Omit<
          NonNullable<GeneratedGetProductsOp["parameters"]["query"]>,
          "sort"
        > & {
          sort?: ProductSortOptionDto;
          minRating?: number;
          ids?: string | string[];
        };
      };
    };
  };

  "/api/v1/catalog/recently-viewed": {
    get: {
      parameters?: {
        query?: {
          limit?: number;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": Array<
              components["schemas"]["ProductResponseDto"] & {
                ratingAvg?: number;
                reviewCount?: number;
              }
            >;
          };
        };
      };
    };
    post: {
      requestBody: {
        content: {
          "application/json": { productId: string };
        };
      };
      responses: {
        204: {
          content?: never;
        };
      };
    };
    delete: {
      responses: {
        204: {
          content?: never;
        };
      };
    };
  };

  "/api/v1/catalog/recently-viewed/sync": {
    post: {
      requestBody: {
        content: {
          "application/json": { productIds: string[] };
        };
      };
      responses: {
        204: {
          content?: never;
        };
      };
    };
  };

  "/api/v1/catalog/products/facets": {
    get: Omit<GeneratedGetFacetsOp, "parameters"> & {
      parameters: {
        query?: NonNullable<GeneratedGetFacetsOp["parameters"]["query"]> & {
          minRating?: number;
        };
      };
    };
  };

  // ── Product Reviews & Ratings ──────────────────────────────────────────
  "/api/v1/reviews": {
    post: {
      requestBody: {
        content: {
          "application/json": CreateReviewInput;
        };
      };
      responses: {
        201: {
          content: {
            "application/json": CreateReviewResponse;
          };
        };
      };
    };
  };

  "/api/v1/reviews/orders/{orderId}": {
    parameters: { path: { orderId: string } };
    get: {
      parameters: { path: { orderId: string } };
      responses: {
        200: {
          content: {
            "application/json": OrderReviewStatusResponse;
          };
        };
      };
    };
  };

  "/api/v1/products/{productId}/reviews": {
    parameters: { path: { productId: string } };
    get: {
      parameters: {
        path: { productId: string };
        query?: {
          rating?: number;
          sort?: ReviewSortOption;
          cursor?: string;
          limit?: number;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": ProductReviewsResponse;
          };
        };
      };
    };
  };
}
