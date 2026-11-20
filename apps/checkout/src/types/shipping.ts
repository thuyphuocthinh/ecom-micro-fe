export interface CalculateShippingFeePayload {
  addressId?: string;
  wardCode?: string;
}

export interface CalculateShippingFeeResponse {
  shippingFee: number;
}
