import {
  createContext,
  useContext,
  useId,
  type ReactNode,
  type ComponentProps,
} from "react";
import { cx } from "./cx.ts";
import { Radio } from "./Radio.tsx";

interface RadioGroupContextValue {
  name: string;
  value?: string;
  onChange?: (val: string) => void;
  disabled?: boolean;
}

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

export interface RadioGroupProps {
  name?: string;
  value?: string;
  onChange?: (val: string) => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

export function RadioGroup({
  name: explicitName,
  value,
  onChange,
  disabled = false,
  className,
  children,
}: RadioGroupProps) {
  const generatedName = useId();
  const name = explicitName || generatedName;

  return (
    <RadioGroupContext.Provider value={{ name, value, onChange, disabled }}>
      <div role="radiogroup" className={cx("flex flex-col gap-3", className)}>
        {children}
      </div>
    </RadioGroupContext.Provider>
  );
}

export interface RadioGroupItemProps extends Omit<
  ComponentProps<typeof Radio>,
  "name" | "checked" | "onChange"
> {
  value: string;
  description?: ReactNode;
  badge?: ReactNode;
}

function RadioGroupItem({
  value,
  label,
  description,
  badge,
  disabled: itemDisabled,
  className,
  id: explicitId,
  ...props
}: RadioGroupItemProps) {
  const ctx = useContext(RadioGroupContext);
  if (!ctx) {
    throw new Error("<RadioGroup.Item> must be used within <RadioGroup>");
  }

  const generatedId = useId();
  const id = explicitId || generatedId;
  const isSelected = ctx.value === value;
  const isDisabled = ctx.disabled || itemDisabled;

  const handleClick = () => {
    if (!isDisabled && ctx.onChange) {
      ctx.onChange(value);
    }
  };

  return (
    <div
      onClick={handleClick}
      className={cx(
        "flex gap-3.5 items-start p-4 rounded-xl border transition-all select-none cursor-pointer",
        isSelected
          ? "border-brand bg-brand-tint/20 ring-1 ring-brand shadow-xs"
          : "border-line bg-canvas hover:border-ink/40",
        isDisabled && "opacity-55 cursor-not-allowed hover:border-line",
        className,
      )}
    >
      <Radio
        id={id}
        name={ctx.name}
        value={value}
        checked={isSelected}
        disabled={isDisabled}
        onChange={handleClick}
        label={
          <div className="flex flex-col gap-1 min-w-0 flex-1 -mt-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-ink">{label}</span>
              {badge && <span className="shrink-0">{badge}</span>}
            </div>
            {description && (
              <div className="text-sm text-muted leading-relaxed font-normal">
                {description}
              </div>
            )}
          </div>
        }
        className="w-full"
        {...props}
      />
    </div>
  );
}

RadioGroup.Item = RadioGroupItem;

export interface RadioGroupPillProps extends Omit<
  ComponentProps<"input">,
  "type" | "size"
> {
  value: string;
  label: ReactNode;
  swatch?: string;
  soldOut?: boolean;
}

function RadioGroupPill({
  value,
  label,
  swatch,
  soldOut = false,
  disabled: itemDisabled,
  className,
  id: explicitId,
  ...props
}: RadioGroupPillProps) {
  const ctx = useContext(RadioGroupContext);
  if (!ctx) {
    throw new Error("<RadioGroup.Pill> must be used within <RadioGroup>");
  }

  const generatedId = useId();
  const id = explicitId || generatedId;
  const isSelected = ctx.value === value;
  const isDisabled = ctx.disabled || itemDisabled;

  const handleClick = () => {
    if (!isDisabled && ctx.onChange) {
      ctx.onChange(value);
    }
  };

  return (
    <label
      htmlFor={id}
      className={cx(
        "relative inline-flex items-center gap-2.5 min-h-[46px] px-3.5 py-1.5 border rounded-[12px] text-[14.5px] font-medium transition-all select-none",
        isDisabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer",
        isSelected
          ? "border-brand bg-brand-tint text-ink shadow-[0_0_0_1px_var(--color-brand,#2f6fed)]"
          : "border-line bg-white text-ink hover:border-ink/50",
        className,
      )}
    >
      <input
        {...props}
        id={id}
        name={ctx.name}
        type="radio"
        value={value}
        checked={isSelected}
        disabled={isDisabled}
        onChange={handleClick}
        className="peer sr-only"
        aria-label={`${typeof label === "string" ? label : value}${soldOut ? " - Hết hàng" : ""}`}
      />

      {/* Focus visible indicator */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-[12px] pointer-events-none peer-focus-visible:ring-3 peer-focus-visible:ring-brand/25 peer-focus-visible:border-brand"
      />

      {/* Color Dot Swatch (nếu có) */}
      {swatch && (
        <span
          aria-hidden="true"
          className="size-5 rounded-full border border-ink/20 shrink-0"
          style={{ backgroundColor: swatch }}
        />
      )}

      <span>{label}</span>

      {soldOut && (
        <span className="text-muted text-[13px] font-normal">· Hết hàng</span>
      )}
    </label>
  );
}

RadioGroup.Pill = RadioGroupPill;
