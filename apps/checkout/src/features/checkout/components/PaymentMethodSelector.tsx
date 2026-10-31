import { RadioGroup } from "@ecom/ui";
import type { PaymentMethod } from "@/types";

export interface PaymentMethodSelectorProps {
  selectedMethod: PaymentMethod;
  onSelectMethod: (method: PaymentMethod) => void;
}

export function PaymentMethodSelector({
  selectedMethod,
  onSelectMethod,
}: PaymentMethodSelectorProps) {
  return (
    <section
      aria-labelledby="pay-title"
      className="bg-canvas border border-line rounded-2xl p-6 flex flex-col gap-4 shadow-sm"
    >
      <h2 id="pay-title" className="font-head text-xl font-bold text-ink">
        Cách thanh toán
      </h2>

      <RadioGroup
        name="payment_method"
        value={selectedMethod}
        onChange={(val) => onSelectMethod(val as PaymentMethod)}
      >
        <RadioGroup.Item
          value="ONLINE"
          label="Thanh toán trực tuyến"
          description="Sau khi đặt, bạn có 15 phút để trả tiền. Hàng được giữ cho bạn trong thời gian đó."
        />
        <RadioGroup.Item
          value="COD"
          label="Tiền mặt khi nhận hàng"
          description="Đơn được xác nhận ngay. Bạn trả tiền cho người giao hàng."
        />
      </RadioGroup>
    </section>
  );
}
