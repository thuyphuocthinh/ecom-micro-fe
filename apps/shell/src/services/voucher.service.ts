import { api, type ApiResult } from "@ecom/api";
import type { VoucherListItem } from "@/types";

export const voucherService = {
  getVouchers(): Promise<ApiResult<VoucherListItem[]>> {
    return api.get("/vouchers", { silent: true }) as Promise<
      ApiResult<VoucherListItem[]>
    >;
  },
};
