import { Link } from "react-router";
import { Card, buttonClasses } from "@ecom/ui";
import { Icon } from "@/components/common/Icon.tsx";

export function VouchersEmptyState() {
  return (
    <Card className="p-12 text-center flex flex-col items-center gap-3 shadow-xs">
      <div className="size-12 rounded-full bg-brand-tint text-brand flex items-center justify-center">
        <Icon name="tag" size={24} />
      </div>
      <h2 className="font-head font-bold text-xl text-ink">
        Hiện chưa có mã giảm giá nào khả dụng
      </h2>
      <p className="text-[15px] text-ink-2 max-w-[420px] leading-relaxed">
        Các chương trình ưu đãi mới sẽ xuất hiện tại đây khi được phát hành.
      </p>
      <Link
        to="/search"
        className={buttonClasses({ variant: "primary", size: "md" })}
      >
        Khám phá sản phẩm
      </Link>
    </Card>
  );
}
