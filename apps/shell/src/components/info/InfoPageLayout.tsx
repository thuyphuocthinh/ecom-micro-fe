import type { ReactNode } from "react";
import { Link } from "react-router";
import {
  Card,
  Icon,
  Tag,
  buttonClasses,
  cx,
  linkClasses,
  type IconName,
  type TagTone,
} from "@ecom/ui";
import { STORE_ROUTES } from "@/constants/store-info.ts";

export interface InfoTocItem {
  id: string;
  label: string;
}

export interface InfoHighlightItem {
  id: string;
  icon: IconName;
  title: string;
  description: string;
  tone?: "brand" | "ok" | "warn";
}

export interface InfoFaqItem {
  question: string;
  answer: string;
}

export interface InfoPageLayoutProps {
  breadcrumbLabel: string;
  badgeLabel: string;
  badgeTone?: TagTone;
  updatedAt?: string;
  title: string;
  description: string;
  toc?: readonly InfoTocItem[];
  children: ReactNode;
}

const HIGHLIGHT_ICON_STYLES: Record<"brand" | "ok" | "warn", string> = {
  brand: "bg-brand-tint text-brand",
  ok: "bg-ok-tint text-ok",
  warn: "bg-warn-tint text-warn",
};

export function InfoPageLayout({
  breadcrumbLabel,
  badgeLabel,
  badgeTone = "brand",
  updatedAt = "Cập nhật: 12/2026",
  title,
  description,
  toc = [],
  children,
}: InfoPageLayoutProps) {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-10 py-8 pb-20 space-y-6">
      <nav
        aria-label="Đường dẫn"
        className="text-sm text-muted flex items-center gap-1.5"
      >
        <Link to="/" className="hover:text-ink text-muted transition-colors">
          Trang chủ
        </Link>
        <span aria-hidden="true" className="text-muted/60">
          /
        </span>
        <span aria-current="page" className="text-ink font-medium">
          {breadcrumbLabel}
        </span>
      </nav>

      <Card className="p-6 sm:p-8 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tag tone={badgeTone}>{badgeLabel}</Tag>
          <span className="text-xs text-muted">{updatedAt}</span>
        </div>
        <h1 className="font-head text-2xl sm:text-4xl font-bold text-ink tracking-tight leading-tight">
          {title}
        </h1>
        <p className="text-[15px] sm:text-base text-ink-2 leading-relaxed max-w-3xl">
          {description}
        </p>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start">
        <div className="space-y-6 min-w-0">{children}</div>

        <aside
          aria-label="Điều hướng và hỗ trợ nhanh"
          className="space-y-4 lg:sticky lg:top-6"
        >
          {toc.length > 0 && (
            <Card className="p-5 space-y-3">
              <h2 className="font-head text-base font-bold text-ink">
                Mục lục nội dung
              </h2>
              <nav aria-label="Mục lục">
                <ul className="space-y-1.5 list-none m-0 p-0">
                  {toc.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="block rounded-control px-2.5 py-1.5 text-sm text-ink-2 hover:text-brand hover:bg-brand-tint/60 transition-colors"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </Card>
          )}

          <Card className="p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-xl bg-brand-tint text-brand flex items-center justify-center shrink-0">
                <Icon name="headphones" size={20} />
              </div>
              <div className="space-y-1">
                <h2 className="font-head text-base font-bold text-ink">
                  Cần hỗ trợ ngay?
                </h2>
                <p className="text-[13.5px] text-muted leading-relaxed">
                  Theo dõi trạng thái đơn hoặc gửi yêu cầu kèm ảnh để CSKH xử lý
                  nhanh.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Link
                to={STORE_ROUTES.SUPPORT}
                className={cx(
                  buttonClasses({ variant: "primary", size: "sm" }),
                  "w-full",
                )}
              >
                <Icon name="headphones" size={16} />
                <span>Tạo phiếu hỗ trợ</span>
              </Link>
              <Link
                to={STORE_ROUTES.ORDERS}
                className={cx(
                  buttonClasses({ variant: "secondary", size: "sm" }),
                  "w-full",
                )}
              >
                <Icon name="package" size={16} />
                <span>Xem đơn hàng của tôi</span>
              </Link>
              <Link
                to={STORE_ROUTES.CONTACT}
                className={cx(
                  linkClasses(),
                  "inline-flex items-center justify-center gap-1 min-h-9 text-[13.5px]",
                )}
              >
                <span>Kênh liên hệ & Hotline</span>
                <Icon name="chevron-right" size={14} />
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export function InfoHighlightGrid({
  items,
}: {
  items: readonly InfoHighlightItem[];
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {items.map((item) => (
        <Card key={item.id} className="p-5 space-y-3">
          <div
            className={`size-11 rounded-xl flex items-center justify-center ${
              HIGHLIGHT_ICON_STYLES[item.tone ?? "brand"]
            }`}
          >
            <Icon name={item.icon} size={22} />
          </div>
          <div className="space-y-1">
            <h2 className="font-sans text-[15.5px] font-bold text-ink leading-snug">
              {item.title}
            </h2>
            <p className="text-[13.5px] text-ink-2 leading-relaxed">
              {item.description}
            </p>
          </div>
        </Card>
      ))}
    </div>
  );
}

export function PolicyFaqCard({
  id,
  title = "Câu hỏi thường gặp",
  items,
}: {
  id: string;
  title?: string;
  items: readonly InfoFaqItem[];
}) {
  return (
    <Card id={id} className="p-6 space-y-4 scroll-mt-6">
      <h2 className="font-head text-xl font-bold text-ink">{title}</h2>
      <div className="divide-y divide-line">
        {items.map((faq) => (
          <details
            key={faq.question}
            className="group py-3.5 first:pt-1 last:pb-1"
          >
            <summary className="flex items-center justify-between gap-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden font-semibold text-[15px] text-ink hover:text-brand transition-colors">
              <span>{faq.question}</span>
              <Icon
                name="chevron-down"
                size={18}
                className="text-muted shrink-0 transition-transform duration-150 group-open:rotate-180"
              />
            </summary>
            <p className="mt-2.5 text-sm text-ink-2 leading-relaxed">
              {faq.answer}
            </p>
          </details>
        ))}
      </div>
    </Card>
  );
}
