import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { ApiError, storefrontEvents } from "@ecom/api";
import { cartService } from "@/services/cart.service.ts";
import { GUEST_CART_STORAGE_KEY } from "@/utils/cart.ts";
import {
  MERGE_FAILED_MESSAGE,
  MERGE_PARTIAL_MESSAGE,
  mergeGuestCart,
} from "./guest-cart-merge.ts";

vi.mock("sonner", () => ({
  toast: { info: vi.fn(), success: vi.fn(), error: vi.fn() },
}));

const putGuestCart = (items: unknown) =>
  localStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items));
const guestCart = () => localStorage.getItem(GUEST_CART_STORAGE_KEY);
const answered = (outcomes: string[]) =>
  ({
    data: {
      results: outcomes.map((outcome, i) => ({
        skuId: `S${i}`,
        outcome,
        quantity: 1,
      })),
      lineCount: outcomes.length,
    },
  }) as never;

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  localStorage.clear();
});

describe("mergeGuestCart", () => {
  it("sends the guest cart once, with a key, then forgets it and tells the apps (AC-50)", async () => {
    putGuestCart([
      { skuId: "A", quantity: 2, productName: "AirPods", price: 1 },
      { skuId: "B", quantity: 1, productName: "Case", price: 1 },
    ]);
    const merge = vi
      .spyOn(cartService, "merge")
      .mockResolvedValue(answered(["merged", "merged"]));
    const changed = vi.fn();
    const stop = storefrontEvents.cart.onChanged(changed);

    await mergeGuestCart();
    stop();

    expect(merge).toHaveBeenCalledTimes(1);
    expect(merge).toHaveBeenCalledWith(
      [
        { skuId: "A", quantity: 2 },
        { skuId: "B", quantity: 1 },
      ],
      expect.any(String),
    );
    expect(guestCart()).toBeNull();
    expect(changed).toHaveBeenCalled();
    expect(toast.info).not.toHaveBeenCalled();
  });

  it("adds up a SKU written twice and leaves out lines it cannot read", async () => {
    putGuestCart([
      { skuId: "A", quantity: 2 },
      { skuId: "A", quantity: 3 },
      { skuId: "", quantity: 1 },
      { skuId: "C", quantity: 0 },
      { skuId: "D", quantity: 1.5 },
      { quantity: 1 },
      null,
      "E",
      { skuId: "F", quantity: 5000 },
    ]);
    const merge = vi
      .spyOn(cartService, "merge")
      .mockResolvedValue(answered(["merged", "capped"]));

    await mergeGuestCart();

    expect(merge.mock.calls[0][0]).toEqual([
      { skuId: "A", quantity: 5 },
      { skuId: "F", quantity: 1000 }, // within what the endpoint takes
    ]);
  });

  it.each(["capped", "unavailable", "cartFull"])(
    "says once that some items did not fit when one is %s (AC-51)",
    async (outcome) => {
      putGuestCart([
        { skuId: "A", quantity: 1 },
        { skuId: "B", quantity: 1 },
      ]);
      vi.spyOn(cartService, "merge").mockResolvedValue(
        answered(["merged", outcome]),
      );

      await mergeGuestCart();

      expect(toast.info).toHaveBeenCalledTimes(1);
      expect(toast.info).toHaveBeenCalledWith(MERGE_PARTIAL_MESSAGE);
      expect(guestCart()).toBeNull();
    },
  );

  it("keeps the guest cart and says so when the merge fails, without throwing (AC-52)", async () => {
    putGuestCart([{ skuId: "A", quantity: 1 }]);
    vi.spyOn(cartService, "merge").mockRejectedValue(
      new ApiError({
        status: 503,
        code: "CART-005",
        message: "Cart unavailable",
      }),
    );

    await expect(mergeGuestCart()).resolves.toBeUndefined();

    expect(guestCart()).not.toBeNull();
    expect(toast.info).toHaveBeenCalledTimes(1);
    expect(toast.info).toHaveBeenCalledWith(MERGE_FAILED_MESSAGE);
  });

  it.each([
    ["no guest cart", null],
    ["an empty guest cart", "[]"],
    ["a guest cart that is not JSON", "{oops"],
  ])("does not call the server for %s (AC-53)", async (_, raw) => {
    if (raw !== null) localStorage.setItem(GUEST_CART_STORAGE_KEY, raw);
    const merge = vi.spyOn(cartService, "merge");

    await mergeGuestCart();

    expect(merge).not.toHaveBeenCalled();
    expect(toast.info).not.toHaveBeenCalled();
  });

  it("sends one request when called again while the first runs (AC-54)", async () => {
    putGuestCart([{ skuId: "A", quantity: 1 }]);
    let answer!: (value: unknown) => void;
    const merge = vi.spyOn(cartService, "merge").mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }) as never,
    );

    const first = mergeGuestCart();
    const second = mergeGuestCart();
    answer(answered(["merged"]));
    await Promise.all([first, second]);

    expect(merge).toHaveBeenCalledTimes(1);
  });

  it("sends at most 50 items and says the rest did not fit", async () => {
    putGuestCart(
      Array.from({ length: 52 }, (_, i) => ({ skuId: `S${i}`, quantity: 1 })),
    );
    const merge = vi
      .spyOn(cartService, "merge")
      .mockResolvedValue(answered(Array(50).fill("merged")));

    await mergeGuestCart();

    expect(merge.mock.calls[0][0]).toHaveLength(50);
    expect(toast.info).toHaveBeenCalledWith(MERGE_PARTIAL_MESSAGE);
  });
});
