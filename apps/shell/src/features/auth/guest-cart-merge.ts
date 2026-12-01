import { toast } from "sonner";
import { createIdempotencyKey } from "@ecom/api";
import { cartService } from "@/services/cart.service.ts";
import { clearGuestCart, readGuestCartLines } from "@/utils/cart.ts";

export const MERGE_PARTIAL_MESSAGE =
  "Một số sản phẩm trong giỏ không thể thêm đủ vào giỏ hàng của bạn.";
export const MERGE_FAILED_MESSAGE =
  "Chưa thêm được các sản phẩm đã chọn trước đó vào giỏ hàng, vui lòng thử lại sau.";

interface MergeResponse {
  results?: { outcome?: string }[];
}

let running: Promise<void> | null = null;

/**
 * Moves the guest cart (in this browser) into the cart of the person who just signed in, with one
 * `POST /cart/merge` (AC-50). Only `login()` calls it, so only the tab that signed in merges (AC-54);
 * a second call while one runs gets the same promise. It never throws: a failed merge keeps the
 * guest cart for the next login and only says so (AC-52).
 */
export function mergeGuestCart(): Promise<void> {
  running ??= run().finally(() => {
    running = null;
  });
  return running;
}

async function run(): Promise<void> {
  const { lines, dropped } = readGuestCartLines();
  if (lines.length === 0) return; // AC-53

  let response: MergeResponse;
  try {
    const res = await cartService.merge(lines, createIdempotencyKey());
    response = (res.data ?? {}) as MergeResponse;
  } catch {
    toast.info(MERGE_FAILED_MESSAGE);
    return;
  }

  clearGuestCart();
  const partial =
    dropped > 0 ||
    (response.results ?? []).some((result) => result.outcome !== "merged");
  if (partial) toast.info(MERGE_PARTIAL_MESSAGE); // AC-51
}
