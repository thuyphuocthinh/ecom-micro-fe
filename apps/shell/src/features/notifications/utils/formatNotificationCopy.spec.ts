import { describe, expect, it } from "vitest";
import { formatVnd } from "@/features/orders/utils/order-format.ts";
import { formatRelativeNotificationTime } from "@/utils/format.ts";
import { formatNotificationCopy } from "./formatNotificationCopy.ts";

describe("formatNotificationCopy", () => {
  it("formats order & payment notifications with formatted VND and short order code", () => {
    const created = formatNotificationCopy({
      type: "ORDER_CREATED",
      targetId: "ord_123456789",
      title: "Fallback title",
      body: "Fallback body",
      payload: { total: 250000 },
    });
    expect(created.title).toBe("Đặt hàng thành công");
    expect(created.body).toContain("#ORD_1234");
    expect(created.body).toContain(formatVnd(250000));

    const shipping = formatNotificationCopy({
      type: "ORDER_SHIPPING",
      targetId: "ord_123456789",
      title: "Fallback",
      body: "Fallback",
      payload: { carrier: "GHN", trackingCode: "GHN999" },
    });
    expect(shipping).toEqual({
      title: "Đơn hàng đang trên đường giao",
      body: "Đơn #ORD_1234 đã giao cho GHN (Mã: GHN999).",
    });

    const paid = formatNotificationCopy({
      type: "PAYMENT_SUCCEEDED",
      targetId: "ord_123456789",
      title: "Fallback",
      body: "Fallback",
      payload: { amount: 150000 },
    });
    expect(paid.title).toBe("Thanh toán thành công");
    expect(paid.body).toContain(formatVnd(150000));
  });

  it("formats support notifications from ticketCode, senderName, and preview", () => {
    const reply = formatNotificationCopy({
      type: "SUPPORT_STAFF_REPLIED",
      targetId: "tkt_1",
      title: "Fallback",
      body: "Fallback body",
      payload: {
        ticketCode: "TK-001",
        senderName: "Lan CSKH",
        preview: "Shop đã kiểm tra đơn cho bạn",
      },
    });
    expect(reply).toEqual({
      title: "CSKH đã phản hồi #TK-001",
      body: 'Lan CSKH: "Shop đã kiểm tra đơn cho bạn"',
    });

    const resolved = formatNotificationCopy({
      type: "SUPPORT_TICKET_RESOLVED",
      targetId: "tkt_1",
      title: "Fallback",
      body: "Phiếu đã xong",
      payload: { ticketCode: "TK-002", subject: "Hoàn tiền đơn hàng" },
    });
    expect(resolved).toEqual({
      title: "Yêu cầu #TK-002 đã giải quyết",
      body: "Hoàn tiền đơn hàng",
    });
  });

  it("formats VOUCHER_PUBLISHED for PERCENTAGE and FIXED_AMOUNT", () => {
    const percentage = formatNotificationCopy({
      type: "VOUCHER_PUBLISHED",
      targetId: "v_1",
      title: "Fallback",
      body: "Fallback",
      payload: {
        voucherCode: "SALE20",
        voucherName: "Flash Sale",
        discountType: "PERCENTAGE",
        discountValue: 20,
        maxDiscount: 50000,
        minOrderValue: 200000,
      },
    });
    expect(percentage.title).toBe("Mã giảm giá mới: SALE20");
    expect(percentage.body).toContain("Giảm 20% tối đa");
    expect(percentage.body).toContain(formatVnd(50000));
    expect(percentage.body).toContain("(Flash Sale)");
    expect(percentage.body).toContain(formatVnd(200000));

    const fixed = formatNotificationCopy({
      type: "VOUCHER_PUBLISHED",
      targetId: "v_2",
      title: "Fallback",
      body: "Fallback",
      payload: {
        voucherCode: "GIAM30K",
        discountType: "FIXED_AMOUNT",
        discountValue: 30000,
        minOrderValue: 0,
      },
    });
    expect(fixed.title).toBe("Mã giảm giá mới: GIAM30K");
    expect(fixed.body).toBe(`Giảm ${formatVnd(30000)}.`);
  });

  it("falls back to backend snapshot title/body for unknown future types or incomplete payloads", () => {
    const unknown = formatNotificationCopy({
      type: "NEW_FUTURE_EVENT",
      targetId: "x_1",
      title: "Thông báo mới từ hệ thống",
      body: "Nội dung snapshot",
      payload: {},
    });
    expect(unknown).toEqual({
      title: "Thông báo mới từ hệ thống",
      body: "Nội dung snapshot",
    });

    const malformedVoucher = formatNotificationCopy({
      type: "VOUCHER_PUBLISHED",
      targetId: "v_3",
      title: "Mã ưu đãi",
      body: "Xem chi tiết",
      payload: { voucherCode: "ONLY_CODE" },
    });
    expect(malformedVoucher).toEqual({
      title: "Mã ưu đãi",
      body: "Xem chi tiết",
    });
  });
});

describe("formatRelativeNotificationTime", () => {
  const now = new Date("2026-12-03T12:00:00.000Z");

  it("formats recent timestamps in Vietnamese", () => {
    expect(
      formatRelativeNotificationTime("2026-12-03T11:59:35.000Z", now),
    ).toBe("Vừa xong");
    expect(
      formatRelativeNotificationTime("2026-12-03T11:45:00.000Z", now),
    ).toBe("15 phút trước");
    expect(
      formatRelativeNotificationTime("2026-12-03T09:00:00.000Z", now),
    ).toBe("3 giờ trước");
    expect(
      formatRelativeNotificationTime("2026-12-02T09:00:00.000Z", now),
    ).toBe("Hôm qua");
    expect(formatRelativeNotificationTime("invalid-date", now)).toBe("");
  });
});
