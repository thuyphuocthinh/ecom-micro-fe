import { useCallback } from "react";
import { toast } from "sonner";
import { ApiError } from "@ecom/api";
import { useAddToCart } from "@/features/cart/useAddToCart.ts";
import { useBusyKeys } from "@/features/cart/useBusyKeys.ts";
import type { Product } from "@/types";

export function useProductAddToCart() {
  const addToCartMutation = useAddToCart();
  const addingProducts = useBusyKeys();

  const addProductToCart = useCallback(
    async (product: Product) => {
      const firstSku = product.skus?.[0];
      const skuId = firstSku?.id || `sku_${product.id}`;
      const price = firstSku?.price ?? product.minPrice ?? 0;
      const available = firstSku?.stock ?? 99;

      try {
        await addToCartMutation.mutateAsync({
          skuId,
          productId: product.id,
          productName: product.name,
          thumbnail: product.thumbnail,
          attributes:
            (firstSku?.attributes as Record<string, string> | null) ?? null,
          price,
          available,
          quantity: 1,
        });
        toast.success(`Đã thêm "${product.name}" vào giỏ hàng`);
      } catch (error) {
        // A refusal of the server was already shown by the API client
        if (error instanceof ApiError) return;
        toast.error("Không thể thêm vào giỏ hàng, vui lòng thử lại");
      }
    },
    [addToCartMutation],
  );

  const handleAddToCart = useCallback(
    (product: Product) =>
      addingProducts.run(product.id, () => addProductToCart(product)),
    [addingProducts, addProductToCart],
  );

  return {
    handleAddToCart,
    isAdding: addingProducts.isBusy,
  };
}
