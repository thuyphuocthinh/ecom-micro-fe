import { useEffect, useState, type FormEvent } from "react";
import { Button, Card, Icon, Image, StarRatingInput, Textarea } from "@ecom/ui";
import type { OrderItem } from "@/types";

const MAX_COMMENT_LENGTH = 1000;

export interface WriteReviewModalProps {
  isOpen: boolean;
  orderId: string;
  item: OrderItem | null;
  isPending?: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    orderId: string;
    skuId: string;
    rating: number;
    comment?: string;
  }) => Promise<void>;
}

export function WriteReviewModal({
  isOpen,
  orderId,
  item,
  isPending = false,
  onClose,
  onSubmit,
}: WriteReviewModalProps) {
  if (!isOpen || !item) return null;

  return (
    <WriteReviewModalBody
      key={item.skuId}
      orderId={orderId}
      item={item}
      isPending={isPending}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}

function WriteReviewModalBody({
  orderId,
  item,
  isPending = false,
  onClose,
  onSubmit,
}: Omit<WriteReviewModalProps, "isOpen" | "item"> & { item: OrderItem }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [ratingError, setRatingError] = useState<string | undefined>();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isPending) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isPending, onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setRatingError("Vui lòng chọn từ 1 đến 5 sao.");
      return;
    }
    const trimmed = comment.trim();
    await onSubmit({
      orderId,
      skuId: item.skuId,
      rating,
      comment: trimmed ? trimmed : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-60 bg-ink/55 flex items-center justify-center p-4 sm:p-6 overscroll-contain"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) onClose();
      }}
    >
      <Card
        role="dialog"
        aria-modal="true"
        aria-labelledby="write-review-title"
        className="max-w-[500px] w-full p-6 sm:p-7 flex flex-col gap-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="write-review-title" className="font-head text-2xl text-ink">
            Đánh giá sản phẩm
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Đóng hộp thoại"
            disabled={isPending}
            onClick={onClose}
          >
            <Icon name="x" size={18} />
          </Button>
        </div>

        <div className="flex items-center gap-3 p-3 rounded-control bg-canvas border border-line">
          <div className="size-12 rounded-control overflow-hidden bg-brand-tint border border-line shrink-0 flex items-center justify-center">
            <Image
              src={item.thumbnail}
              alt={item.productName}
              className="size-full object-cover"
              fallback={
                <Icon name="package" size={20} className="text-brand" />
              }
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-sm text-ink truncate">
              {item.productName}
            </p>
            <p className="text-xs text-muted tnum">Số lượng: {item.quantity}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <StarRatingInput
            label="Chất lượng sản phẩm"
            value={rating}
            onChange={(val) => {
              setRating(val);
              setRatingError(undefined);
            }}
            error={ratingError}
            disabled={isPending}
          />

          <div className="flex flex-col gap-1.5">
            <Textarea
              label="Nhận xét (tùy chọn)"
              placeholder="Chia sẻ thêm cảm nhận của bạn về sản phẩm..."
              maxLength={MAX_COMMENT_LENGTH}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              disabled={isPending}
              rows={4}
            />
            <span className="text-xs text-muted self-end tnum">
              {comment.length}/{MAX_COMMENT_LENGTH}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isPending}
            >
              Đóng
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={isPending}
              disabled={rating < 1 || rating > 5}
            >
              Gửi đánh giá
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
