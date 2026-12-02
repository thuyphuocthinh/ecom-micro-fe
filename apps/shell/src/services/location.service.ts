import { api, type ApiResult } from "@ecom/api";
import type { Province, Ward } from "@/types";

export type { Province, Ward } from "@/types";

export const locationService = {
  getProvinces(): Promise<ApiResult<Province[]>> {
    return api.get("/locations/provinces") as Promise<ApiResult<Province[]>>;
  },

  getWards(provinceCode: string): Promise<ApiResult<Ward[]>> {
    return api.get("/locations/provinces/{code}/wards", {
      params: { code: provinceCode },
    }) as Promise<ApiResult<Ward[]>>;
  },
};
