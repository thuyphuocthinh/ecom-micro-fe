/**
 * Centralized Query Key Factory for all Storefront Applications.
 * Đảm bảo tính toàn vẹn của cache và chia sẻ invalidation xuyên suốt Micro-Frontends.
 */
export const queryKeys = {
  products: {
    all: ["products"] as const,
    list: (filters: Record<string, unknown> | object = {}) =>
      [...queryKeys.products.all, "list", filters] as const,
    detail: (id: string | undefined) =>
      [...queryKeys.products.all, "detail", id] as const,
    suggest: (query: string) =>
      [...queryKeys.products.all, "suggest", query] as const,
    facets: (filters: Record<string, unknown> | object = {}) =>
      [...queryKeys.products.all, "facets", filters] as const,
    bestsellers: (limit = 8) =>
      [...queryKeys.products.all, "bestsellers", limit] as const,
    related: (categoryId?: string, currentProductId?: string) =>
      [
        ...queryKeys.products.all,
        "related",
        categoryId,
        currentProductId,
      ] as const,
    recentlyViewed: (
      scope: "guest" | "user" = "guest",
      key?: string | number,
    ) =>
      key === undefined
        ? ([...queryKeys.products.all, "recently-viewed", scope] as const)
        : ([...queryKeys.products.all, "recently-viewed", scope, key] as const),
  },
  categories: {
    all: ["categories"] as const,
    list: (parentId?: string) =>
      [...queryKeys.categories.all, "list", parentId] as const,
    detail: (id: string | undefined) =>
      [...queryKeys.categories.all, "detail", id] as const,
  },
  cart: {
    all: ["cart"] as const,
    summary: () => [...queryKeys.cart.all, "summary"] as const,
    vouchers: () => [...queryKeys.cart.all, "vouchers"] as const,
    voucherPreview: (code: string) =>
      [...queryKeys.cart.all, "voucher-preview", code] as const,
  },
  addresses: {
    all: ["addresses"] as const,
    list: () => [...queryKeys.addresses.all, "list"] as const,
  },
  locations: {
    all: ["locations"] as const,
    provinces: () => [...queryKeys.locations.all, "provinces"] as const,
    wards: (provinceCode: string) =>
      [...queryKeys.locations.all, "wards", provinceCode] as const,
  },
  orders: {
    all: ["orders"] as const,
    list: (filters: Record<string, unknown> | object = {}) =>
      [...queryKeys.orders.all, "list", filters] as const,
    counts: (filters: Record<string, unknown> | object = {}) =>
      [...queryKeys.orders.all, "counts", filters] as const,
    detail: (id: string) => [...queryKeys.orders.all, "detail", id] as const,
    payments: (orderId: string) =>
      [...queryKeys.orders.all, "payments", orderId] as const,
  },
  user: {
    all: ["user"] as const,
    me: () => [...queryKeys.user.all, "me"] as const,
    sessions: () => [...queryKeys.user.all, "sessions"] as const,
  },
  ai: {
    all: ["ai"] as const,
    sessionLists: () => [...queryKeys.ai.all, "sessions"] as const,
    sessions: (filters: Record<string, unknown> | object = {}) =>
      [...queryKeys.ai.sessionLists(), filters] as const,
    history: (sessionId: string) =>
      [...queryKeys.ai.all, "history", sessionId] as const,
  },
  support: {
    all: ["support"] as const,
    lists: () => [...queryKeys.support.all, "list"] as const,
    list: (filters: Record<string, unknown> | object = {}) =>
      [...queryKeys.support.lists(), filters] as const,
    detail: (id: string | undefined) =>
      [...queryKeys.support.all, "detail", id] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    lists: () => [...queryKeys.notifications.all, "list"] as const,
    list: (filters: Record<string, unknown> | object = {}) =>
      [...queryKeys.notifications.lists(), filters] as const,
    unreadCount: () =>
      [...queryKeys.notifications.all, "unread-count"] as const,
  },
  reviews: {
    all: ["reviews"] as const,
    product: (
      productId: string | undefined,
      filters: Record<string, unknown> | object = {},
    ) => [...queryKeys.reviews.all, "product", productId, filters] as const,
    order: (orderId: string | undefined) =>
      [...queryKeys.reviews.all, "order", orderId] as const,
  },
} as const;
