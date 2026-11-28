import type { ComponentProps } from "react";
import { cx } from "./cx";
import { Spinner } from "./Spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md" | "lg" | "icon-sm" | "icon" | "icon-lg";
export type ButtonShape = "control" | "pill" | "card";
export type ButtonAlign = "center" | "between";

const BASE =
  "inline-flex items-center gap-2 border border-transparent font-semibold leading-none no-underline cursor-pointer touch-manipulation transition-colors disabled:opacity-55 disabled:cursor-not-allowed aria-disabled:opacity-55 aria-disabled:cursor-not-allowed";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary:
    "bg-white text-ink border-field-border hover:bg-canvas hover:border-ink-2",
  ghost: "bg-transparent text-ink-2 hover:bg-ink/6",
};

const SHAPES: Record<ButtonShape, string> = {
  control: "rounded-control",
  pill: "rounded-full",
  card: "rounded-card",
};

const ALIGNS: Record<ButtonAlign, string> = {
  center: "justify-center",
  between: "justify-between",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-5 text-[15px]",
  lg: "min-h-13 px-7 text-base",
  "icon-sm": "size-8 p-0",
  icon: "size-11 p-0",
  "icon-lg": "size-14 p-0",
};

/** The look of a button, for a link that must look like one: <Link className={buttonClasses({ variant: "primary" })}>. */
export function buttonClasses({
  variant = "primary",
  size = "md",
  shape = "control",
  align = "center",
  wrap = false,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  align?: ButtonAlign;
  wrap?: boolean;
} = {}): string {
  return cx(
    BASE,
    ALIGNS[align],
    SHAPES[shape],
    wrap ? "whitespace-normal" : "whitespace-nowrap",
    VARIANTS[variant],
    SIZES[size],
  );
}

/** The look of a link inside a sentence. */
export function linkClasses(): string {
  return "font-semibold text-brand underline underline-offset-[3px] cursor-pointer hover:text-brand-dark";
}

export interface ButtonProps extends ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  align?: ButtonAlign;
  wrap?: boolean;
  /** The action is under way: shows a spinner and cannot be pressed again (no double send). */
  loading?: boolean;
}

export function Button({
  variant,
  size,
  shape,
  align,
  wrap,
  loading = false,
  type = "button",
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx(
        buttonClasses({ variant, size, shape, align, wrap }),
        className,
      )}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}
