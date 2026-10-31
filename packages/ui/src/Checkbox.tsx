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
      ...rest
    },
    ref,
  ) {
    const generatedId = useId();
    const id = explicitId || generatedId;
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;

    return (
      <div className={cx("flex flex-col gap-1", className)}>
        <label
          htmlFor={id}
          className={cx(
            "flex items-start gap-2.5 text-[15px] select-none text-ink leading-normal transition-colors",
            disabled
              ? "opacity-55 cursor-not-allowed"
              : "cursor-pointer hover:text-brand",
          )}
        >
          <span className="relative flex items-center justify-center mt-0.5 shrink-0">
            <input
              {...rest}
              ref={ref}
              id={id}
              type="checkbox"
              disabled={disabled}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : hint ? hintId : undefined}
              className="peer sr-only"
            />
            {/* Custom Checkbox Box */}
            <span
              aria-hidden="true"
              className={cx(
                "size-5 rounded-[6px] border bg-white transition-all flex items-center justify-center",
                error
                  ? "border-err"
                  : "border-field-border peer-focus-visible:ring-3 peer-focus-visible:ring-brand/25 peer-focus-visible:border-brand",
                "peer-checked:bg-brand peer-checked:border-brand peer-checked:text-white",
                "peer-indeterminate:bg-brand peer-indeterminate:border-brand peer-indeterminate:text-white",
                disabled && "peer-checked:bg-muted peer-checked:border-muted",
              )}
            >
              {indeterminate ? (
                <Icon
                  name="minus"
                  size={14}
                  className="stroke-[3] text-white"
                />
              ) : (
                <Icon
                  name="check"
                  size={14}
                  className="stroke-[2.5] text-white transition-transform scale-0 peer-checked:scale-100"
                />
              )}
            </span>
          </span>

          {label && <span className="font-medium text-ink">{label}</span>}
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
