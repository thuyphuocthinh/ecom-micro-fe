import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys.ts";
import { shippingService } from "@/services";

export interface ShippingFeeParams {
  addressId?: string | null;
  wardCode?: string | null;
  hasItems: boolean;
}

export function useShippingFeeQuery({
  addressId,
  wardCode,
  hasItems,
}: ShippingFeeParams) {
  const isEnabled = hasItems && Boolean(addressId || wardCode);

  return useQuery({
    queryKey: queryKeys.checkout.shippingFee(addressId, wardCode),
    queryFn: () =>
      shippingService.calculateFee({
        addressId: addressId !== "new" ? (addressId ?? undefined) : undefined,
        wardCode: addressId === "new" ? (wardCode ?? undefined) : undefined,
      }),
    enabled: isEnabled,
    staleTime: 60_000,
  });
}
