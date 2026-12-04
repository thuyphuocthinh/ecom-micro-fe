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
  { id: "dieu-kien", label: "1. Điều kiện áp dụng" },
  { id: "quy-trinh", label: "2. Quy trình đổi trả 4 bước" },
  { id: "hoan-tien", label: "3. Thời gian hoàn tiền" },
  { id: "faq", label: "4. Câu hỏi thường gặp" },
];

const HIGHLIGHTS: readonly InfoHighlightItem[] = [
  {
    id: "window-7d",
    icon: "rotate-ccw",
    tone: "brand",
    title: "Đổi trả trong 7 ngày",
    description:
      "Áp dụng từ khi đơn hàng chuyển sang trạng thái Đã giao đối với sản phẩm lỗi hoặc giao sai/thiếu.",
  },
  {
    id: "auto-refund",
    icon: "shield-check",
    tone: "ok",
    title: "Hủy đơn hoàn tiền tự động",
    description:
      "Đơn thanh toán trực tuyến được hủy trước khi giao sẽ hoàn tiền tự động về phương thức ban đầu.",
  },
  {
    id: "ticket-tracking",
    icon: "headphones",
    tone: "warn",
    title: "Xử lý minh bạch qua Ticket",
    description:
      "Gửi ảnh thực tế và trao đổi trực tiếp với CSKH, theo dõi tiến trình ngay trong tài khoản.",
  },
];

const ELIGIBLE_CASES = [
  "Sản phẩm gặp lỗi kỹ thuật hoặc lỗi phần cứng từ nhà sản xuất trong 7 ngày đầu sử dụng.",
  "Giao sai phân loại (màu sắc, dung lượng, kích cỡ), sai mẫu hoặc thiếu số lượng sản phẩm trong đơn.",
  "Kiện hàng bị biến dạng, móp méo hoặc hư hỏng trong quá trình vận chuyển (ưu tiên có ảnh/video mở hộp).",
  "Sản phẩm đổi do nhu cầu (nếu hỗ trợ) còn nguyên tem niêm phong, hộp và đầy đủ phụ kiện đi kèm.",
] as const;

const INELIGIBLE_CASES = [
  "Quá thời hạn 7 ngày tính từ thời điểm đơn hàng được hệ thống ghi nhận Đã giao (DELIVERED).",
  "Sản phẩm hư hỏng do tác động vật lý từ người dùng: rơi vỡ, thấm nước hoặc tự ý tháo mở sửa chữa.",
  "Không có mã đơn hàng hợp lệ trên hệ thống hoặc thiếu thông tin đối chiếu với nội dung khiếu nại.",
] as const;

const RETURN_STEPS = [
  {
    step: 1,
    title: "Kiểm tra đơn hàng",
    detail:
      "Mở mục Đơn hàng của tôi, đối chiếu mã đơn và xác nhận thời điểm giao hàng còn trong hạn 7 ngày.",
  },
  {
    step: 2,
    title: "Gửi phiếu hỗ trợ kèm ảnh",
    detail:
      "Tạo yêu cầu tại mục Hỗ trợ khách hàng, chọn danh mục Đơn hàng / giao vận hoặc Đổi trả / hoàn tiền và đính kèm tối đa 5 ảnh.",
  },
  {
    step: 3,
    title: "CSKH xác nhận tiếp nhận",
    detail:
      "Nhân viên CSKH kiểm tra minh chứng và phản hồi trực tiếp qua khung chat trong 2–4 giờ làm việc để hướng dẫn thu hồi.",
  },
  {
    step: 4,
    title: "Đổi mới hoặc hoàn tiền",
    detail:
      "Ngay khi xác nhận kiện hàng hoàn, hệ thống gửi sản phẩm thay thế hoặc kích hoạt hoàn tiền theo kênh thanh toán.",
  },
] as const;

const REFUND_TIMELINE = [
  {
    channel: "Thanh toán trực tuyến (VietQR / PayOS)",
    systemAction: "Tự động kích hoạt ngay khi hủy đơn / duyệt hoàn",
    arrival: "1 – 3 ngày làm việc (tùy ngân hàng)",
  },
  {
    channel: "Tiền mặt khi nhận hàng (COD)",
    systemAction: "Xử lý trong vòng 24 giờ sau khi xác nhận hoàn",
    arrival: "Chuyển khoản về tài khoản khách cung cấp (1 – 3 ngày làm việc)",
  },
] as const;

const FAQ_ITEMS: readonly InfoFaqItem[] = [
  {
    question: "Tôi có mất phí vận chuyển khi trả hàng lỗi không?",
    answer:
      "Không. Cửa hàng chịu toàn bộ chi phí thu hồi và gửi bù nếu nguyên nhân phát sinh do lỗi sản phẩm hoặc giao sai/thiếu hàng.",
  },
  {
    question: "Tôi có thể hủy đơn trực tiếp mà không cần liên hệ CSKH không?",
    answer:
      "Có. Với đơn hàng đang ở trạng thái Chờ thanh toán hoặc Chờ xác nhận (trước khi giao), bạn có thể bấm Hủy đơn ngay trong trang chi tiết đơn hàng; tồn kho và giao dịch online sẽ được tự động xử lý.",
  },
  {
    question: "Làm sao biết yêu cầu đổi trả của tôi đã được phản hồi?",
    answer:
      "Mọi cập nhật và tin nhắn mới từ CSKH sẽ hiển thị qua biểu tượng chuông thông báo theo thời gian thực và qua email đăng ký tài khoản.",
  },
];

export function ReturnsPolicyPage() {
  return (
    <InfoPageLayout
      breadcrumbLabel="Chính sách đổi trả"
      badgeLabel="Chính sách hậu mãi"
      title="Chính sách đổi trả & hoàn tiền"
      description="Áp dụng trong vòng 7 ngày kể từ khi đơn hàng được giao thành công. Hủy đơn trước khi giao được xử lý và hoàn tiền tự động."
      toc={TOC_ITEMS}
    >
      <InfoHighlightGrid items={HIGHLIGHTS} />

      <div
        id="dieu-kien"
        className="grid grid-cols-1 md:grid-cols-2 gap-4 scroll-mt-6"
      >
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Tag tone="ok">Được hỗ trợ đổi trả</Tag>
          </div>
          <ul className="space-y-2.5 list-none m-0 p-0">
            {ELIGIBLE_CASES.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-ink-2 leading-relaxed"
              >
                <Icon
                  name="check-circle"
                  size={17}
                  className="text-ok shrink-0 mt-0.5"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Tag tone="sale">Không áp dụng đổi trả</Tag>
          </div>
          <ul className="space-y-2.5 list-none m-0 p-0">
            {INELIGIBLE_CASES.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-ink-2 leading-relaxed"
              >
                <Icon
                  name="x-circle"
                  size={17}
                  className="text-sale shrink-0 mt-0.5"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card id="quy-trinh" className="p-6 space-y-5 scroll-mt-6">
        <h2 className="font-head text-xl font-bold text-ink">
          2. Quy trình đổi trả 4 bước
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {RETURN_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-control border border-line bg-canvas/60 p-4 space-y-2"
            >
              <div className="flex items-center gap-2.5">
                <span className="size-7 rounded-full bg-brand-tint text-brand font-head font-bold text-sm inline-flex items-center justify-center shrink-0">
                  {item.step}
                </span>
                <h3 className="font-sans text-[15px] font-bold text-ink">
                  {item.title}
                </h3>
              </div>
              <p className="text-[13.5px] text-ink-2 leading-relaxed">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </Card>

      <Card id="hoan-tien" className="p-6 space-y-4 scroll-mt-6">
        <h2 className="font-head text-xl font-bold text-ink">
          3. Thời gian hoàn tiền
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                <th className="py-2.5 pr-4 font-semibold">Kênh thanh toán</th>
                <th className="py-2.5 pr-4 font-semibold">Xử lý hệ thống</th>
                <th className="py-2.5 font-semibold">Thời gian nhận tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-ink-2">
              {REFUND_TIMELINE.map((row) => (
                <tr key={row.channel}>
                  <td className="py-3 pr-4 font-semibold text-ink">
                    {row.channel}
                  </td>
                  <td className="py-3 pr-4">{row.systemAction}</td>
                  <td className="py-3">{row.arrival}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <PolicyFaqCard id="faq" items={FAQ_ITEMS} />
    </InfoPageLayout>
  );
}

export default ReturnsPolicyPage;
