/**
 * Payload chi tiết cho sự kiện thêm sản phẩm vào giỏ hàng
 */
export interface CartAddPayload {
  productId?: string | null;
  skuId: string;
  quantity: number;
}

/**
 * Danh mục sự kiện Storefront xuyên suốt các Micro-Frontends
 */
export interface StorefrontEventMap {
  "cart:changed": undefined;
  "cart:add": CartAddPayload;
}

/**
 * Type-Safe Event Manager cho Storefront.
 * Quản lý tập trung mọi sự kiện giao tiếp giữa Shell, Catalog và Checkout.
 */
export const storefrontEvents = {
  cart: {
    /**
     * Phát sự kiện thông báo giỏ hàng đã thay đổi (thêm, sửa, xoá).
     * Mọi component hiển thị số lượng giỏ hàng sẽ tự động refetch hoặc đọc lại local count.
     */
    emitChanged(): void {
      if (typeof window === "undefined") return;
      window.dispatchEvent(new CustomEvent("cart:changed"));
    },

    /**
     * Lắng nghe sự kiện giỏ hàng thay đổi.
     * @returns Hàm huỷ đăng ký (cleanup function) dùng trực tiếp trong useEffect.
     */
    onChanged(listener: () => void): () => void {
      if (typeof window === "undefined") return () => {};
      const handler = () => listener();
      window.addEventListener("cart:changed", handler);
      return () => window.removeEventListener("cart:changed", handler);
    },

    /**
     * Phát sự kiện khi một sản phẩm cụ thể được thêm vào giỏ hàng.
     */
    emitAdd(payload: CartAddPayload): void {
      if (typeof window === "undefined") return;
      window.dispatchEvent(new CustomEvent("cart:add", { detail: payload }));
    },

    /**
     * Lắng nghe sự kiện sản phẩm được thêm vào giỏ hàng kèm payload chi tiết.
     */
    onAdd(listener: (payload: CartAddPayload) => void): () => void {
      if (typeof window === "undefined") return () => {};
      const handler = (e: Event) => {
        const customEvent = e as CustomEvent<CartAddPayload>;
        listener(customEvent.detail);
      };
      window.addEventListener("cart:add", handler);
      return () => window.removeEventListener("cart:add", handler);
    },
  },
} as const;
