import { describe, expect, it } from "vitest";
import { resolveStorefrontNotificationRoute } from "./resolveNotificationRoute.ts";

describe("resolveStorefrontNotificationRoute", () => {
  it("resolves ORDER, SUPPORT_TICKET, and VOUCHER routes properly", () => {
    expect(
      resolveStorefrontNotificationRoute({
        targetType: "ORDER",
        targetId: "ord_123",
        payload: {},
      }),
    ).toBe("/account/orders/ord_123");

    expect(
      resolveStorefrontNotificationRoute({
        targetType: "SUPPORT_TICKET",
        targetId: "tkt_99",
        payload: {},
      }),
    ).toBe("/account/support/tkt_99");

    expect(
      resolveStorefrontNotificationRoute({
        targetType: "VOUCHER",
        targetId: "v_1",
        payload: { voucherCode: "SALE 20%" },
      }),
    ).toBe("/account/vouchers?code=SALE%2020%25");
  });

  it("handles missing ids or unknown target types safely", () => {
    expect(
      resolveStorefrontNotificationRoute({
        targetType: "ORDER",
        targetId: "   ",
        payload: {},
      }),
    ).toBe("/account/orders");

    expect(
      resolveStorefrontNotificationRoute({
        targetType: "SUPPORT_TICKET",
        targetId: "",
        payload: {},
      }),
    ).toBe("/account/support");

    expect(
      resolveStorefrontNotificationRoute({
        targetType: "VOUCHER",
        targetId: "v_2",
        payload: {},
      }),
    ).toBe("/account/vouchers");

    expect(
      resolveStorefrontNotificationRoute({
        targetType: "UNKNOWN_ENTITY",
        targetId: "x_1",
        payload: {},
      }),
    ).toBe("/account");
  });
});
