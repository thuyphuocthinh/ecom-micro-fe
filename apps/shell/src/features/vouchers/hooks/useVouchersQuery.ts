import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/constants/queryKeys.ts";
import { voucherService } from "@/services/voucher.service.ts";

export function useVouchersQuery() {
  return useQuery({
    queryKey: queryKeys.cart.vouchers(),
    queryFn: async () => (await voucherService.getVouchers()).data ?? [],
    retry: false,
    staleTime: 5_000,
  });
}
