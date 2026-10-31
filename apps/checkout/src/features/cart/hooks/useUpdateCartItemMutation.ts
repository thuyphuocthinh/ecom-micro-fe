import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cartService } from "@/services/cart.service.ts";
import { queryKeys } from "@/constants/queryKeys.ts";
import { storefrontEvents } from "@ecom/api";
import {
  isGuestSession,
  updateGuestCartItemQuantity,
} from "@/features/cart/utils/guest-cart.ts";
import type { CartResponse } from "@/types";

export interface UpdateCartItemArgs {
  skuId: string;
  quantity: number;
}

export function useUpdateCartItemMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ skuId, quantity }: UpdateCartItemArgs) => {
      if (isGuestSession()) {
        updateGuestCartItemQuantity(skuId, quantity);
        return { skuId, quantity };
      }
      return cartService.setQuantity(skuId, quantity);
    },

    onMutate: async ({ skuId, quantity }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.cart.all });

      const previousCart = queryClient.getQueryData<CartResponse>(
        queryKeys.cart.all,
      );

      if (previousCart) {
        const nextItems = previousCart.items.map((item) =>
          item.skuId === skuId ? { ...item, quantity } : item,
        );
        const subtotal = nextItems.reduce(
          (sum, i) => sum + (i.price ?? i.addedPrice) * i.quantity,
          0,
        );
        const quantityCount = nextItems.reduce((sum, i) => sum + i.quantity, 0);

        queryClient.setQueryData<CartResponse>(queryKeys.cart.all, {
          ...previousCart,
          items: nextItems,
          subtotal,
          quantityCount,
        });
      }

      return { previousCart };
    },

    onError: (_error, _variables, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(queryKeys.cart.all, context.previousCart);
      }
    },

    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cart.all });
      storefrontEvents.cart.emitChanged();
    },
  });
}
