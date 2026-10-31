import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { cx } from "./cx.ts";

export interface RadioProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "size"
> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string;
}

export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { label, hint, error, className, id: explicitId, disabled, ...rest },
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
          "inline-flex items-start gap-2.5 text-[15px] select-none text-ink leading-normal transition-colors",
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
            type="radio"
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : hint ? hintId : undefined}
            className="peer sr-only"
          />
          {/* Custom Radio Outer Circle */}
          <span
            aria-hidden="true"
            className={cx(
              "size-5 rounded-full border bg-white flex items-center justify-center transition-all",
              error
                ? "border-err"
                : "border-field-border peer-focus-visible:ring-3 peer-focus-visible:ring-brand/25 peer-focus-visible:border-brand",
              "peer-checked:border-brand",
              disabled && "peer-checked:border-muted",
            )}
          >
            {/* Custom Radio Inner Dot */}
            <span
              className={cx(
                "size-2.5 rounded-full bg-brand transition-transform scale-0 peer-checked:scale-100",
                disabled && "bg-muted",
              )}
            />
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
});
