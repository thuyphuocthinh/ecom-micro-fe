import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, TextField } from "@ecom/ui";
import {
  priceRangeFilterSchema,
  type PriceRangeFormInput,
  type PriceRangeFormValues,
} from "../schemas/price-range.schema.ts";

export interface PriceRangeFilterProps {
  minPrice?: number;
  maxPrice?: number;
  onApply: (range: { minPrice?: number; maxPrice?: number }) => void;
  onClear: () => void;
}

const PRESETS = [
  { id: "all", label: "Tất cả mức giá", min: undefined, max: undefined },
  { id: "lt500", label: "Dưới 500.000 ₫", min: undefined, max: 500000 },
  {
    id: "mid",
    label: "500.000 ₫ đến 1.500.000 ₫",
    min: 500000,
    max: 1500000,
  },
  { id: "gt1500", label: "Trên 1.500.000 ₫", min: 1500000, max: undefined },
];

export function PriceRangeFilter({
  minPrice,
  maxPrice,
  onApply,
  onClear,
}: PriceRangeFilterProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PriceRangeFormInput, any, PriceRangeFormValues>({
    resolver: zodResolver(priceRangeFilterSchema),
    mode: "onSubmit",
    defaultValues: {
      minPrice: minPrice !== undefined ? String(minPrice) : "",
      maxPrice: maxPrice !== undefined ? String(maxPrice) : "",
    },
  });

  // Sync form values when external props change
  useEffect(() => {
    reset({
      minPrice: minPrice !== undefined ? String(minPrice) : "",
      maxPrice: maxPrice !== undefined ? String(maxPrice) : "",
    });
  }, [minPrice, maxPrice, reset]);

  // Determine which preset is active
  const activePreset = PRESETS.find((p) => {
    if (p.id === "all") return minPrice === undefined && maxPrice === undefined;
    return p.min === minPrice && p.max === maxPrice;
  })?.id;

  const handleSelectPreset = (presetId: string) => {
    const preset = PRESETS.find((p) => p.id === presetId);
    if (!preset || preset.id === "all") {
      reset({ minPrice: "", maxPrice: "" });
      onClear();
      return;
    }
    reset({
      minPrice: preset.min !== undefined ? String(preset.min) : "",
      maxPrice: preset.max !== undefined ? String(preset.max) : "",
    });
    onApply({ minPrice: preset.min, maxPrice: preset.max });
  };

  const onSubmit = (data: PriceRangeFormValues) => {
    onApply({ minPrice: data.minPrice, maxPrice: data.maxPrice });
  };

  const handleClear = () => {
    reset({ minPrice: "", maxPrice: "" });
    onClear();
  };

  const hasFilter = minPrice !== undefined || maxPrice !== undefined;
  const generalError = errors.minPrice?.message || errors.maxPrice?.message;

  return (
    <fieldset className="border-0 p-0 m-0 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <legend className="font-head font-bold text-lg text-ink mb-1.5 p-0">
          Khoảng giá
        </legend>
        {hasFilter && (
          <button
            type="button"
            onClick={handleClear}
            className="text-xs font-semibold text-brand hover:underline cursor-pointer"
          >
            Xóa
          </button>
        )}
      </div>

      {/* Preset Radio Options */}
      <div className="flex flex-col">
        {PRESETS.map((preset) => {
          const isChecked =
            activePreset === preset.id ||
            (!activePreset && preset.id === "all" && !hasFilter);

          return (
            <label
              key={preset.id}
              className="flex items-center gap-3 min-h-[40px] cursor-pointer text-[15px] hover:text-brand group"
            >
              <input
                type="radio"
                name="price_preset"
                checked={isChecked}
                onChange={() => handleSelectPreset(preset.id)}
                className="size-4.5 text-brand focus:ring-brand border-line cursor-pointer accent-brand"
              />
              <span
                className={`tnum text-ink group-hover:text-brand transition-colors ${
                  isChecked ? "font-semibold text-brand" : ""
                }`}
              >
                {preset.label}
              </span>
            </label>
          );
        })}
      </div>

      {/* Custom Min / Max Inputs */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-2.5 pt-1"
      >
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <TextField
              id="min-price"
              label={<span className="sr-only">Giá tối thiểu</span>}
              type="number"
              min="0"
              step="10000"
              placeholder="Từ ₫"
              className="text-sm tnum px-3 py-1.5 min-h-[38px] rounded-[8px]"
              {...register("minPrice")}
            />
          </div>

          <span className="text-muted text-xs select-none self-center">—</span>

          <div className="flex-1 min-w-0">
            <TextField
              id="max-price"
              label={<span className="sr-only">Giá tối đa</span>}
              type="number"
              min="0"
              step="10000"
              placeholder="Đến ₫"
              className="text-sm tnum px-3 py-1.5 min-h-[38px] rounded-[8px]"
              {...register("maxPrice")}
            />
          </div>
        </div>

        {generalError && (
          <p role="alert" className="text-xs font-medium text-err">
            {generalError}
          </p>
        )}

        <Button
          type="submit"
          variant="secondary"
          size="md"
          className="w-full justify-center text-xs font-semibold"
        >
          Áp dụng giá
        </Button>
      </form>
    </fieldset>
  );
}
