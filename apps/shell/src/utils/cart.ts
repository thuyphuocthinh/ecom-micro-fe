import { storefrontEvents } from "@ecom/api";

export const GUEST_CART_STORAGE_KEY = "ecom_guest_cart";

/** The most items the server cart takes in one merge (its line limit). */
export const MAX_GUEST_MERGE_LINES = 50;
/** The most units of one item the merge endpoint accepts (the cart then holds it at 99). */
const MAX_GUEST_MERGE_QUANTITY = 1000;

export interface GuestCartLine {
  skuId: string;
  quantity: number;
}

/** The raw guest cart array, or null when there is none or it cannot be read. */
function readGuestCart(): unknown[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null; // blocked storage or broken JSON
  }
}

export function getGuestCartCount(): number {
  return readGuestCart()?.length ?? 0;
}

/**
 * The guest cart as `{ skuId, quantity }` for `POST /cart/merge`: lines that are not what the apps
 * write are left out, the same SKU twice counts once (units added up), units are kept within what
 * the endpoint accepts. `dropped` says how many lines did not fit in one merge.
 */
export function readGuestCartLines(): {
  lines: GuestCartLine[];
  dropped: number;
} {
  const bySku = new Map<string, number>();
  for (const item of readGuestCart() ?? []) {
    if (typeof item !== "object" || item === null) continue;
    const { skuId, quantity } = item as Record<string, unknown>;
    if (typeof skuId !== "string" || skuId.length === 0 || skuId.length > 100)
      continue;
    if (!Number.isInteger(quantity) || (quantity as number) < 1) continue;
    bySku.set(skuId, (bySku.get(skuId) ?? 0) + (quantity as number));
  }

  const all = [...bySku].map(([skuId, quantity]) => ({
    skuId,
    quantity: Math.min(quantity, MAX_GUEST_MERGE_QUANTITY),
  }));
  return {
    lines: all.slice(0, MAX_GUEST_MERGE_LINES),
    dropped: Math.max(0, all.length - MAX_GUEST_MERGE_LINES),
  };
}

/** Forgets the guest cart and tells every app the cart changed. */
export function clearGuestCart(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(GUEST_CART_STORAGE_KEY);
  } catch {
    return; // blocked storage: there was nothing to forget
  }
  storefrontEvents.cart.emitChanged();
}

/**
 * Returns an accessible label for the cart button/link.
 * E.g., 0 -> "Giỏ hàng, đang trống", 3 -> "Giỏ hàng, 3 sản phẩm"
 */
export function formatCartAriaLabel(count: number): string {
  const safeCount = Math.max(0, Math.floor(count));
  if (safeCount === 0) {
    return "Giỏ hàng, đang trống";
  }
  return `Giỏ hàng, ${safeCount} sản phẩm`;
}
