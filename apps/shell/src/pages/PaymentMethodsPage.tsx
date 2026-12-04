import { Card, Icon, Tag } from "@ecom/ui";
import {
  InfoHighlightGrid,
  InfoPageLayout,
  PolicyFaqCard,
  type InfoFaqItem,
  type InfoHighlightItem,
  type InfoTocItem,
} from "@/components/info/InfoPageLayout.tsx";

const TOC_ITEMS: readonly InfoTocItem[] = [
  { id: "phuong-thuc", label: "1. Các phương thức hỗ trợ" },
  { id: "bao-ve", label: "2. Cơ chế bảo vệ giao dịch" },
  { id: "su-co", label: "3. Xử lý sự cố thường gặp" },
];

const PAYMENT_PROTECTIONS: readonly InfoHighlightItem[] = [
  {
    id: "hold-15m",
    icon: "clock",
    tone: "brand",
    title: "Giữ hàng 15 phút khi thanh toán",
    description:
      "Tồn kho sản phẩm được tạm giữ trong 15 phút khi bạn tạo phiên thanh toán QR, tránh hết hàng giữa chừng.",
  },
  {
    id: "idempotent",
    icon: "shield-check",
    tone: "ok",
    title: "Chống trừ tiền hai lần",
    description:
      "Mỗi giao dịch gắn khóa Idempotency duy nhất: mạng chập chờn hay tải lại trang vẫn chỉ tính một lần.",
  },
  {
    id: "auto-release",
    icon: "rotate-ccw",
    tone: "warn",
    title: "Tự động hoàn & nhả giữ",
    description:
      "Hủy đơn hợp lệ trước khi giao hoặc quá hạn QR tự động trả hàng về kho và kích hoạt hoàn tiền.",
  },
];

const FAQ_ITEMS: readonly InfoFaqItem[] = [
  {
    question: "Nếu mã VietQR hết hạn 15 phút thì xử lý thế nào?",
    answer:
      "Khi bộ đếm 15 phút kết thúc, giao dịch chưa thanh toán sẽ tự hết hạn và trả hàng về kho. Bạn có thể xem lại đơn tại Đơn hàng của tôi hoặc đặt lại đơn mới từ giỏ hàng.",
  },
  {
    question: "Đã chuyển khoản thành công nhưng trạng thái đơn chưa cập nhật?",
    answer:
      "Trang thanh toán tự lắng nghe cập nhật realtime qua kết nối SSE. Nếu ngân hàng đồng bộ chậm quá 5 phút, vui lòng tạo phiếu hỗ trợ kèm mã đơn và ảnh biên lai để CSKH đối soát ngay.",
  },
  {
    question:
      "Mã giảm giá (Voucher) có áp dụng được cho cả COD và VietQR không?",
    answer:
      "Có. Bạn có thể chọn hoặc nhập mã giảm giá ngay tại Giỏ hàng trước khi chuyển sang bước chọn địa chỉ giao hàng và phương thức thanh toán.",
  },
];

export function PaymentMethodsPage() {
  return (
    <InfoPageLayout
      breadcrumbLabel="Phương thức thanh toán"
      badgeLabel="Thanh toán an toàn"
      title="Phương thức thanh toán"
      description="Ecom hỗ trợ thanh toán trực tuyến qua VietQR (PayOS) xác nhận tự động theo thời gian thực hoặc thanh toán tiền mặt khi nhận hàng (COD)."
      toc={TOC_ITEMS}
    >
      <div
        id="phuong-thuc"
        className="grid grid-cols-1 md:grid-cols-2 gap-5 scroll-mt-6"
      >
        <Card className="p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="size-11 rounded-xl bg-brand-tint text-brand flex items-center justify-center">
                <Icon name="qr-code" size={22} />
              </div>
              <Tag tone="brand">Khuyên dùng · Tự động</Tag>
            </div>
            <div className="space-y-1.5">
              <h2 className="font-head text-lg font-bold text-ink">
                Thanh toán trực tuyến (VietQR / PayOS)
              </h2>
              <p className="text-sm text-ink-2 leading-relaxed">
                Quét mã QR bằng ứng dụng ngân hàng hoặc ví điện tử hỗ trợ
                VietQR. Hệ thống điền sẵn số tiền và nội dung chuyển khoản chuẩn
                xác.
              </p>
            </div>
            <ul className="space-y-2 list-none m-0 p-0 text-[13.5px] text-ink-2">
              <li className="flex items-center gap-2">
                <Icon
                  name="check-circle"
                  size={16}
                  className="text-ok shrink-0"
                />
                <span>Xác nhận giao dịch tự động ngay qua SSE realtime</span>
              </li>
              <li className="flex items-center gap-2">
                <Icon
                  name="check-circle"
                  size={16}
                  className="text-ok shrink-0"
                />
                <span>Hỗ trợ hầu hết ngân hàng nội địa 24/7</span>
              </li>
            </ul>
          </div>
          <p className="text-xs text-muted border-t border-line pt-3">
            Đơn được chuyển thẳng sang khâu chuẩn bị hàng ngay khi thanh toán
            hoàn tất.
          </p>
        </Card>

        <Card className="p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="size-11 rounded-xl bg-ok-tint text-ok flex items-center justify-center">
                <Icon name="truck" size={22} />
              </div>
              <Tag tone="default">Tiền mặt</Tag>
            </div>
            <div className="space-y-1.5">
              <h2 className="font-head text-lg font-bold text-ink">
                Thanh toán khi nhận hàng (COD)
              </h2>
              <p className="text-sm text-ink-2 leading-relaxed">
                Đặt hàng ngay và thanh toán trực tiếp cho nhân viên giao vận khi
                bưu kiện được giao tới địa chỉ của bạn.
              </p>
            </div>
            <ul className="space-y-2 list-none m-0 p-0 text-[13.5px] text-ink-2">
              <li className="flex items-center gap-2">
                <Icon
                  name="check-circle"
                  size={16}
                  className="text-ok shrink-0"
                />
                <span>
                  Kiểm tra ngoại quan gói hàng & mã vận đơn trước khi trả tiền
                </span>
              </li>
              <li className="flex items-center gap-2">
                <Icon
                  name="check-circle"
                  size={16}
                  className="text-ok shrink-0"
                />
                <span>Minh bạch tổng tiền ở bước Xác nhận đơn hàng</span>
              </li>
            </ul>
          </div>
          <p className="text-xs text-muted border-t border-line pt-3">
            Không thu thêm phụ phí ẩn ngoài tổng đơn hàng đã hiển thị khi đặt.
          </p>
        </Card>
      </div>

      <section id="bao-ve" className="space-y-3 scroll-mt-6">
        <h2 className="font-head text-xl font-bold text-ink">
          2. Cơ chế bảo vệ giao dịch
        </h2>
        <InfoHighlightGrid items={PAYMENT_PROTECTIONS} />
      </section>

      <PolicyFaqCard
        id="su-co"
        title="3. Xử lý sự cố thường gặp"
        items={FAQ_ITEMS}
      />
    </InfoPageLayout>
  );
}

export default PaymentMethodsPage;
