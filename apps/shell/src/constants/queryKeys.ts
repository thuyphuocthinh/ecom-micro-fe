import { queryKeys as sharedKeys } from "@ecom/api";

/**
 * Centralized Query Key Factory for TanStack Query in Shell.
 * Đồng bộ với sharedKeys của @ecom/api.
 */
export const queryKeys = {
  user: {
    all: sharedKeys.user.all,
    me: sharedKeys.user.me,
    sessions: sharedKeys.user.sessions,
    addresses: sharedKeys.addresses.list,
  },
  cart: sharedKeys.cart,
  ai: sharedKeys.ai,
  support: sharedKeys.support,
  notifications: sharedKeys.notifications,
  locations: sharedKeys.locations,
  orders: sharedKeys.orders,
  reviews: sharedKeys.reviews,
  catalog: {
    all: sharedKeys.products.all,
    bestsellers: sharedKeys.products.bestsellers,
    categories: () => sharedKeys.categories.all,
    suggest: sharedKeys.products.suggest,
    recentlyViewed: sharedKeys.products.recentlyViewed,
  },
} as const;
