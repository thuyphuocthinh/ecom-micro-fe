import type { Sku } from "@/types";
import { RadioGroup } from "@ecom/ui";
import {
  getSkuSwatchHex,
  getSkuDisplayName,
} from "@/features/products/utils/product-detail-format.ts";

export interface ProductSkuSelectorProps {
  skus: Sku[];
  selectedSkuId: string;
  onSelectSku: (skuId: string) => void;
  attributeLabel?: string;
}

export function ProductSkuSelector({
  skus,
  selectedSkuId,
  onSelectSku,
  attributeLabel = "Màu sắc",
}: ProductSkuSelectorProps) {
  if (skus.length <= 1) {
    return null;
  }

  const selectedSku = skus.find((s) => s.id === selectedSkuId) || skus[0];
  const selectedName = selectedSku ? getSkuDisplayName(selectedSku) : "";

  return (
    <fieldset className="border-0 p-0 m-0 min-w-0">
      <legend className="font-semibold text-ink text-[15px] mb-2.5 p-0">
        {attributeLabel}:{" "}
        <span className="font-medium text-ink-2">{selectedName}</span>
      </legend>

      <RadioGroup
        name="product-sku-variant"
        value={selectedSkuId}
        onChange={onSelectSku}
        className="flex-row flex-wrap gap-2.5"
      >
        {skus.map((sku, index) => {
          const isSoldOut =
            sku.inStock === false ||
            (typeof sku.stock === "number" && sku.stock <= 0);
          const name = getSkuDisplayName(sku, index);
          const hex = getSkuSwatchHex(sku);

          return (
            <RadioGroup.Pill
              key={sku.id}
              value={sku.id}
              swatch={hex}
              label={name}
              soldOut={isSoldOut}
            />
          );
        })}
      </RadioGroup>
    </fieldset>
  );
}
