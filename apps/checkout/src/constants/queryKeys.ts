import { queryKeys as sharedKeys } from "@ecom/api";

/**
 * Centralized Query Key Factory for Checkout.
 * Đã hợp nhất với Query Keys của @ecom/api để đảm bảo đồng bộ cache giữa các remotes.
 */
export const queryKeys = {
  cart: sharedKeys.cart,
  checkout: {
    all: ["checkout"] as const,
    addresses: sharedKeys.addresses.list,
    provinces: sharedKeys.locations.provinces,
    wards: sharedKeys.locations.wards,
    order: sharedKeys.orders.detail,
    payments: sharedKeys.orders.payments,
    shippingFee: (addressId?: string | null, wardCode?: string | null) =>
      ["checkout", "shipping-fee", addressId ?? "", wardCode ?? ""] as const,
  },
} as const;
