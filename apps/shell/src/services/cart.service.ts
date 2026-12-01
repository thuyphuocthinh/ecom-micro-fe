import { api } from "@ecom/api";
export type { CartSummary } from "@/types";

export const cartService = {
  getCart(options?: { silent?: boolean }) {
    return api.get("/cart", options);
  },

  /** Puts `quantity` of a SKU into the signed-in customer's cart (the cart on the server). */
  addItem(skuId: string, quantity = 1) {
    return api.post("/cart/items", {
      body: { skuId, quantity },
    });
  },

  /**
   * Merges the guest cart into the signed-in customer's cart in one call. `silent`: the shell says
   * itself what went wrong (the login still succeeds). The same key is sent on a retry.
   */
  merge(items: { skuId: string; quantity: number }[], idempotencyKey: string) {
    return api.post("/cart/merge", {
      body: { items },
      idempotencyKey,
      silent: true,
    });
  },
};
