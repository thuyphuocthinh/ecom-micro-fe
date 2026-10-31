import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { cx } from "./cx.ts";
import { Icon } from "./Icon.tsx";

export interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size"
> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string;
  indeterminate?: boolean;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox(
    {
      label,
      hint,
      error,
      indeterminate,
      className,
      id: explicitId,
      disabled,
      checked,
      ...rest
    },
    ref,
  ) {
    const generatedId = useId();
    const id = explicitId || generatedId;
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;

    const isChecked = checked === true;

    return (
      <div className={cx("flex flex-col gap-1", className)}>
        <label
          htmlFor={id}
          className={cx(
            "inline-flex items-start gap-2.5 text-[15px] select-none text-ink leading-normal transition-colors",
            disabled
              ? "opacity-55 cursor-not-allowed"
              : "cursor-pointer hover:text-brand",
          )}
        >
          <span className="relative flex items-center justify-center mt-0.5 shrink-0 size-5">
            <input
              {...rest}
              ref={ref}
              id={id}
              type="checkbox"
              checked={checked}
              disabled={disabled}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : hint ? hintId : undefined}
              className="peer sr-only"
            />
            {/* Custom Checkbox Box */}
            <span
              aria-hidden="true"
              className={cx(
                "absolute inset-0 size-5 rounded-[6px] border transition-all pointer-events-none",
                "peer-focus-visible:ring-3 peer-focus-visible:ring-brand/25 peer-focus-visible:border-brand",
                disabled
                  ? isChecked
                    ? "bg-muted border-muted text-white"
                    : "bg-canvas border-line"
                  : isChecked
                    ? "bg-brand border-brand text-white shadow-xs"
                    : error
                      ? "bg-white border-err"
                      : "bg-white border-field-border peer-checked:bg-brand peer-checked:border-brand",
                indeterminate && "bg-brand border-brand text-white",
              )}
            />
            {/* Check or Minus Icon */}
            {indeterminate ? (
              <Icon
                name="minus"
                size={14}
                strokeWidth={3}
                className="relative z-10 text-white pointer-events-none"
              />
            ) : (
              <Icon
                name="check"
                size={14}
                strokeWidth={3}
                className={cx(
                  "relative z-10 text-white pointer-events-none transition-all",
                  isChecked
                    ? "scale-100 opacity-100"
                    : "scale-0 opacity-0 peer-checked:scale-100 peer-checked:opacity-100",
                )}
              />
            )}
          </span>

          {label && (
            <span
              className={cx(
                "font-medium transition-colors",
                isChecked ? "text-brand font-semibold" : "text-ink",
              )}
            >
              {label}
            </span>
          )}
        </label>

        {hint && !error && (
          <p id={hintId} className="text-xs text-muted pl-7.5">
            {hint}
          </p>
        )}

        {error && (
          <p
            id={errorId}
            role="alert"
            className="text-xs text-err font-medium pl-7.5"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);
