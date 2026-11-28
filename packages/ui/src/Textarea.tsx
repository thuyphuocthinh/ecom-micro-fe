import { useId, type ComponentProps, type ReactNode } from "react";
import { cx } from "./cx";
import { FIELD_CONTROL_CLASSES } from "./TextField";

export type TextareaSize = "sm" | "md";

export interface TextareaProps extends ComponentProps<"textarea"> {
  label?: ReactNode;
  error?: string;
  size?: TextareaSize;
}

const SIZES: Record<TextareaSize, string> = {
  sm: "min-h-11 py-2.5 text-[13.5px] leading-[1.45]",
  md: "min-h-[84px] py-2.5 text-[15px] leading-normal",
};

/**
 * Common multi-line input tái sử dụng visual contract của TextField (`FIELD_CONTROL_CLASSES`).
 * Hỗ trợ label/error chuẩn accessibility, cỡ chữ gọn không xung đột CSS, và ref React 19.
 */
export function Textarea({
  label,
  error,
  size = "md",
  id,
  className,
  ...props
}: TextareaProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label htmlFor={fieldId} className="text-sm font-semibold text-ink">
          {label}
        </label>
      )}
      <textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        className={cx(
          FIELD_CONTROL_CLASSES,
          SIZES[size],
          "resize-none",
          className,
        )}
        {...props}
      />
      {error && (
        <p aria-live="polite" className="text-[13px] font-medium text-err">
          {error}
        </p>
      )}
    </div>
  );
}
