import { Link, useNavigate } from "react-router";
import { Button, Card, Icon, buttonClasses, cx, linkClasses } from "@ecom/ui";
import { toast } from "sonner";
import { STORE_INFO, STORE_ROUTES } from "@/constants/store-info.ts";
import {
  InfoPageLayout,
  type InfoTocItem,
} from "@/components/info/InfoPageLayout.tsx";
import { openAiAssistant } from "@/features/ai-assistant";
import { useAuth } from "@/features/auth";
import { SupportTicketForm } from "@/features/support";

const TOC_ITEMS: readonly InfoTocItem[] = [
  { id: "kenh-lien-he", label: "1. Kênh liên hệ trực tiếp" },
  { id: "yeu-cau-nhanh", label: "2. Gửi yêu cầu hỗ trợ nhanh" },
];

export function ContactPage() {
  const navigate = useNavigate();
  const { status } = useAuth();

  return (
    <InfoPageLayout
      breadcrumbLabel="Liên hệ & Hỗ trợ"
      badgeLabel="Hỗ trợ khách hàng"
      title="Liên hệ với Ecom"
      description="Đội ngũ CSKH và Trợ lý AI luôn sẵn sàng giải đáp về đơn hàng, đổi trả và tư vấn sản phẩm phù hợp với bạn."
      toc={TOC_ITEMS}
    >
      <div
        id="kenh-lien-he"
        className="grid grid-cols-1 md:grid-cols-3 gap-4 scroll-mt-6"
      >
        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="size-11 rounded-xl bg-brand-tint text-brand flex items-center justify-center">
              <Icon name="headphones" size={22} />
            </div>
            <h2 className="font-head text-base font-bold text-ink">
              Phiếu hỗ trợ CSKH
            </h2>
            <p className="text-[13.5px] text-ink-2 leading-relaxed">
              Trao đổi 1-1 kèm ảnh chụp đơn hàng/sản phẩm và nhận thông báo
              realtime khi CSKH phản hồi.
            </p>
          </div>
          <Link
            to={STORE_ROUTES.SUPPORT}
            className={cx(
              buttonClasses({ variant: "primary", size: "sm" }),
              "w-full",
            )}
          >
            <span>Mở danh sách yêu cầu</span>
            <Icon name="chevron-right" size={14} />
          </Link>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2.5">
            <div className="size-11 rounded-xl bg-ok-tint text-ok flex items-center justify-center">
              <Icon name="bot" size={22} />
            </div>
            <h2 className="font-head text-base font-bold text-ink">
              Trợ lý AI 24/7
            </h2>
            <p className="text-[13.5px] text-ink-2 leading-relaxed">
              Tìm sản phẩm theo ngân sách, kiểm tra tồn kho và chuyển tiếp ngay
              cho CSKH khi cần can thiệp đơn hàng.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={openAiAssistant}
            className="w-full"
          >
            <Icon name="bot" size={16} />
            <span>Mở Trợ lý AI</span>
          </Button>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="size-11 rounded-xl bg-warn-tint text-warn flex items-center justify-center">
            <Icon name="map-pin" size={22} />
          </div>
          <h2 className="font-head text-base font-bold text-ink">
            Hotline & Email
          </h2>
          <dl className="space-y-1.5 text-[13.5px] m-0">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted">Hotline:</dt>
              <dd className="m-0">
                <a href={STORE_INFO.hotlineHref} className={linkClasses()}>
                  {STORE_INFO.hotlineDisplay}
                </a>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted">Email:</dt>
              <dd className="m-0 truncate">
                <a href={STORE_INFO.supportEmailHref} className={linkClasses()}>
                  {STORE_INFO.supportEmail}
                </a>
              </dd>
            </div>
            <div className="pt-1 border-t border-line text-xs text-muted space-y-0.5">
              <p className="m-0">Giờ làm việc: {STORE_INFO.workingHours}</p>
              <p className="m-0">Địa chỉ: {STORE_INFO.address}</p>
            </div>
          </dl>
        </Card>
      </div>

      <Card id="yeu-cau-nhanh" className="p-6 space-y-4 scroll-mt-6">
        <div className="border-b border-line pb-3 space-y-1">
          <h2 className="font-head text-xl font-bold text-ink">
            2. Gửi yêu cầu hỗ trợ nhanh
          </h2>
          <p className="text-sm text-muted">
            Mô tả vấn đề bạn đang gặp phải (có thể kèm mã đơn hàng hoặc ảnh chụp
            để CSKH kiểm tra nhanh nhất).
          </p>
        </div>

        {status === "checking" ? (
          <div
            data-testid="contact-auth-skeleton"
            className="h-32 rounded-control bg-line/40 animate-pulse"
          />
        ) : status === "signedIn" ? (
          <SupportTicketForm
            submitLabel="Gửi yêu cầu hỗ trợ"
            onCancel={() => navigate(STORE_ROUTES.HOME)}
            onCreated={(ticket) => {
              toast.success(`Đã tạo phiếu hỗ trợ #${ticket.ticketCode}`);
              void navigate(`${STORE_ROUTES.SUPPORT}/${ticket.id}`);
            }}
          />
        ) : (
          <div className="rounded-control border border-line bg-canvas p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-semibold text-ink text-sm">
                Đăng nhập để gửi phiếu hỗ trợ và theo dõi phản hồi
              </p>
              <p className="text-xs text-muted">
                Bạn vẫn có thể trò chuyện với Trợ lý AI 24/7 hoặc gọi{" "}
                {STORE_INFO.hotlineDisplay} mà không cần đăng nhập.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to={`/login?returnTo=${encodeURIComponent(STORE_ROUTES.CONTACT)}`}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                Đăng nhập ngay
              </Link>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={openAiAssistant}
              >
                Hỏi Trợ lý AI
              </Button>
            </div>
          </div>
        )}
      </Card>
    </InfoPageLayout>
  );
}

export default ContactPage;
