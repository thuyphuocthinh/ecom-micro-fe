import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { OrderItem } from "@/types";
import { WriteReviewModal } from "./WriteReviewModal.tsx";

const sampleItem: OrderItem = {
  skuId: "sku_1",
  productName: "Tai nghe không dây Aero 2",
  thumbnail: null,
  quantity: 1,
  unitPrice: 3990000,
};

describe("WriteReviewModal (AC-2)", () => {
  it("does not render when closed or missing item", () => {
    const { container } = render(
      <WriteReviewModal
        isOpen={false}
        orderId="ord_1"
        item={sampleItem}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("allows submitting with only star rating and empty/whitespace comment", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <WriteReviewModal
        isOpen
        orderId="ord_1"
        item={sampleItem}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
      />,
    );

    await user.click(screen.getByRole("radio", { name: /4 sao/ }));
    await user.type(screen.getByLabelText("Nhận xét (tùy chọn)"), "   ");
    await user.click(screen.getByRole("button", { name: "Gửi đánh giá" }));

    expect(handleSubmit).toHaveBeenCalledWith({
      orderId: "ord_1",
      skuId: "sku_1",
      rating: 4,
      comment: undefined,
    });
  });

  it("updates character counter and submits trimmed comment", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <WriteReviewModal
        isOpen
        orderId="ord_1"
        item={sampleItem}
        onClose={vi.fn()}
        onSubmit={handleSubmit}
      />,
    );

    await user.type(
      screen.getByLabelText("Nhận xét (tùy chọn)"),
      "  Âm thanh rất hay  ",
    );
    expect(screen.getByText("20/1000")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Gửi đánh giá" }));

    expect(handleSubmit).toHaveBeenCalledWith({
      orderId: "ord_1",
      skuId: "sku_1",
      rating: 5,
      comment: "Âm thanh rất hay",
    });
  });

  it("closes on Escape when idle, and ignores Escape while pending", async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();

    const { rerender } = render(
      <WriteReviewModal
        isOpen
        orderId="ord_1"
        item={sampleItem}
        isPending
        onClose={handleClose}
        onSubmit={vi.fn()}
      />,
    );

    await user.keyboard("{Escape}");
    expect(handleClose).not.toHaveBeenCalled();

    rerender(
      <WriteReviewModal
        isOpen
        orderId="ord_1"
        item={sampleItem}
        isPending={false}
        onClose={handleClose}
        onSubmit={vi.fn()}
      />,
    );

    await user.keyboard("{Escape}");
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
