import { useId, useState, type ReactNode } from "react";
import { Button } from "./Button";
import { Icon } from "./Icon";
import { cx } from "./cx";

const STARS = [1, 2, 3, 4, 5] as const;

const RATING_LABELS: Record<number, string> = {
  1: "Rất tệ",
  2: "Không hài lòng",
  3: "Bình thường",
  4: "Hài lòng",
  5: "Tuyệt vời",
};

export interface StarRatingProps {
  value: number;
  size?: number;
  label?: string;
  className?: string;
}

/** Hiển thị dãy 1–5 sao tĩnh theo design tokens `theme.css`. */
export function StarRating({
  value,
  size = 16,
  label,
  className,
}: StarRatingProps) {
  const rounded = Math.max(0, Math.min(5, Math.round(value)));

  return (
    <span
      role="img"
      aria-label={label ?? `${value} trên 5 sao`}
      className={cx("inline-flex items-center gap-0.5", className)}
    >
      {STARS.map((star) => {
        const filled = star <= rounded;
        return (
          <Icon
            key={star}
            name="star"
            size={size}
            className={
              filled ? "text-warn fill-warn" : "text-line fill-transparent"
            }
          />
        );
      })}
    </span>
  );
}

export interface StarRatingInputProps {
  value: number;
  onChange: (rating: number) => void;
  label?: ReactNode;
  error?: string;
  disabled?: boolean;
  size?: number;
  className?: string;
}

/** Input chọn 1–5 sao chuẩn accessibility (dùng Button + Icon từ @ecom/ui). */
export function StarRatingInput({
  value,
  onChange,
  label,
  error,
  disabled = false,
  size = 28,
  className,
}: StarRatingInputProps) {
  const groupId = useId();
  const [hovered, setHovered] = useState<number>(0);
  const activeRating = hovered > 0 ? hovered : value;

  return (
    <div className={cx("flex flex-col gap-2 w-full", className)}>
      {label && (
        <span id={groupId} className="text-sm font-semibold text-ink">
          {label}
        </span>
      )}

      <div className="flex items-center gap-3 flex-wrap">
        <div
          role="radiogroup"
          aria-labelledby={label ? groupId : undefined}
          className="inline-flex items-center gap-1"
          onMouseLeave={() => setHovered(0)}
        >
          {STARS.map((star) => {
            const isActive = star <= activeRating;
            const isSelected = star === value;
            return (
              <Button
                key={star}
                type="button"
                variant="ghost"
                size="icon-sm"
                role="radio"
                aria-checked={isSelected}
                aria-label={`${star} sao - ${RATING_LABELS[star]}`}
                disabled={disabled}
                onMouseEnter={() => setHovered(star)}
                onClick={() => onChange(star)}
                className="size-10 rounded-control hover:bg-warn-tint"
              >
                <Icon
                  name="star"
                  size={size}
                  className={
                    isActive
                      ? "text-warn fill-warn transition-colors"
                      : "text-line fill-transparent transition-colors"
                  }
                />
              </Button>
            );
          })}
        </div>

        {activeRating >= 1 && (
          <span className="text-sm font-semibold text-warn">
            {RATING_LABELS[activeRating]}
          </span>
        )}
      </div>

      {error && (
        <p aria-live="polite" className="text-[13px] font-medium text-err">
          {error}
        </p>
      )}
    </div>
  );
}
