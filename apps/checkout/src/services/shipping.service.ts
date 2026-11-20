import { api } from "@ecom/api";
import type {
  CalculateShippingFeePayload,
  CalculateShippingFeeResponse,
} from "@/types";

export const shippingService = {
  async calculateFee(payload: CalculateShippingFeePayload): Promise<number> {
    const res = await api.post("/shipping/calculate-fee", {
      body: payload,
      silent: true,
    });
    return (res.data as CalculateShippingFeeResponse)?.shippingFee ?? 0;
  },
};
