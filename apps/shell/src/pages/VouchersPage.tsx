import { useEffect, useRef, type RefObject } from "react";
import { Link, useSearchParams } from "react-router";
import { Button, Card, Spinner, linkClasses } from "@ecom/ui";
import { toast } from "sonner";
import {
  VoucherCard,
  VouchersEmptyState,
  useVouchersQuery,
} from "@/features/vouchers";
import type { VoucherListItem } from "@/types";

type VoucherPageState = "loading" | "error" | "empty" | "ready";

function resolveVoucherPageState(
  isLoading: boolean,
  isError: boolean,
  count: number,
): VoucherPageState {
  if (isLoading) return "loading";
  if (isError) return "error";
  if (count === 0) return "empty";
  return "ready";
}

export function VouchersPage() {
  const [searchParams] = useSearchParams();
  const targetCode = searchParams.get("code")?.trim().toUpperCase() ?? "";
  const highlightedRef = useRef<HTMLDivElement>(null);

  const {
    data: vouchers = [],
    isLoading,
    isError,
    refetch,
  } = useVouchersQuery();

  useEffect(() => {
    if (!targetCode) return;
    highlightedRef.current?.scrollIntoView?.({
      block: "center",
      behavior: "smooth",
    });
  }, [targetCode, vouchers.length]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard?.writeText(code);
      toast.success(`Đã sao chép mã ${code}`);
    } catch {
      toast.error("Không thể sao chép mã lúc này");
    }
  };

  const pageState = resolveVoucherPageState(
    isLoading,
    isError,
    vouchers.length,
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div>
          <h1 className="font-head text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            Kho voucher
          </h1>
          <p className="text-[15px] text-muted mt-1.5">
            Các mã giảm giá hiện có và điều kiện áp dụng cho giỏ hàng của bạn.
          </p>
        </div>

        <Link to="/cart" className={linkClasses()}>
          Đi tới giỏ hàng
        </Link>
      </div>

      <VouchersContent
        pageState={pageState}
        vouchers={vouchers}
        targetCode={targetCode}
        highlightedRef={highlightedRef}
        onRetry={() => void refetch()}
        onCopyCode={(code) => void handleCopyCode(code)}
      />
    </div>
  );
}

interface VouchersContentProps {
  pageState: VoucherPageState;
  vouchers: VoucherListItem[];
  targetCode: string;
  highlightedRef: RefObject<HTMLDivElement | null>;
  onRetry: () => void;
  onCopyCode: (code: string) => void;
}

function VouchersContent({
  pageState,
  vouchers,
  targetCode,
  highlightedRef,
  onRetry,
  onCopyCode,
}: VouchersContentProps) {
  switch (pageState) {
    case "loading":
      return (
        <div
          className="flex min-h-[240px] items-center justify-center p-8"
          role="status"
          aria-label="Đang tải danh sách voucher"
        >
          <Spinner className="size-8 text-brand" />
        </div>
      );

    case "error":
      return (
        <Card className="p-10 text-center space-y-3">
          <p className="text-[15px] text-muted">
            Không thể tải danh sách voucher. Vui lòng thử lại.
          </p>
          <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
            Thử lại
          </Button>
        </Card>
      );

    case "empty":
      return <VouchersEmptyState />;

    case "ready":
      return (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 m-0 p-0 list-none">
          {vouchers.map((voucher) => {
            const isHighlighted =
              Boolean(targetCode) &&
              voucher.code.trim().toUpperCase() === targetCode;
            return (
              <li key={voucher.code} className="h-full flex flex-col">
                <VoucherCard
                  voucher={voucher}
                  isHighlighted={isHighlighted}
                  cardRef={isHighlighted ? highlightedRef : undefined}
                  onCopyCode={onCopyCode}
                />
              </li>
            );
          })}
        </ul>
      );
  }
}

export default VouchersPage;
