import { createApiClient } from "./client";

/** The client every app uses: it shares one login through `session`. */
export const api = createApiClient();

export {
  createApiClient,
  type ApiClient,
  type ApiClientConfig,
  type StreamOptions,
  type PostStreamOptions,
} from "./client";
export {
  session,
  createSession,
  hasActiveSession,
  type Session,
  type TokenPair,
} from "./session";
export { ApiError, CLIENT_ERROR_CODES } from "./errors";
export { createIdempotencyKey } from "./idempotency";
export { TURNSTILE_TOKEN_HEADER } from "./turnstile";
export {
  getOrCreateDeviceId,
  resetMemoryDeviceId,
  DEVICE_ID_HEADER,
  DEVICE_ID_STORAGE_KEY,
  DEVICE_ID_COOKIE_NAME,
} from "./device";
export { userMessageFor, MESSAGES } from "./error-messages";
export type {
  ApiResult,
  ApiSuccess,
  PageMeta,
  RequestOptions,
  ApiPath,
  ResponseData,
  UnwrapApiData,
  paths,
} from "./types";
export type { components } from "./generated/schema";
export type {
  SupportTicketCategoryDto,
  SupportTicketPriorityDto,
  SupportTicketStatusDto,
  SupportSenderTypeDto,
  SupportParticipantDto,
  SupportTicketMessageDto,
  SupportTicketSummaryDto,
  SupportTicketDetailDto,
  CreateSupportTicketBodyDto,
  AiStopBodyDto,
  AiStopResponseDto,
  AiUploadedImageDto,
  AiChatSessionScopeDto,
  AiChatSessionSummaryDto,
  ProductSortOptionDto,
  StorefrontPaths,
} from "./storefront-paths";
export { readEventStream, type ServerSentEvent } from "./event-stream";
export { queryKeys } from "./query-keys";
export {
  storefrontEvents,
  type CartAddPayload,
  type StorefrontEventMap,
} from "./events";
export {
  RECENTLY_VIEWED_STORAGE_KEY,
  RECENTLY_VIEWED_MAX_ITEMS,
  readRecentlyViewedIds,
  recordRecentlyViewedId,
  clearRecentlyViewedIds,
  subscribeRecentlyViewedIds,
} from "./recently-viewed";

// Re-export standard DTO types from schema.d.ts
import type { components } from "./generated/schema";

export type ProductDto = components["schemas"]["ProductResponseDto"] & {
  ratingAvg?: number;
  reviewCount?: number;
};
export type SkuDto = components["schemas"]["SkuResponseDto"];
export type CategoryDto = components["schemas"]["CategoryResponseDto"];
export type CategoryFacetDto =
  components["schemas"]["CategoryProductCountResponseDto"];
export type UserProfileDto = components["schemas"]["UserResponseDto"];
export type SessionDto = components["schemas"]["SessionResponseDto"];
export type OrderSummaryDto = components["schemas"]["OrderSummaryResponseDto"];
export type OrderDetailDto = components["schemas"]["OrderResponseDto"];
export type CartResponseDto = components["schemas"]["CartResponseDto"];
export type AddressDto = components["schemas"]["AddressResponseDto"];
export type ProvinceDto = components["schemas"]["ProvinceDto"];
export type WardDto = components["schemas"]["WardDto"];
export type VoucherListItemDto =
  components["schemas"]["VoucherListItemResponseDto"];
