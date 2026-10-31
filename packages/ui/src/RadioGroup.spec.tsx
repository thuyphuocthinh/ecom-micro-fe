import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RadioGroup } from "./RadioGroup.tsx";

describe("RadioGroup", () => {
  it("renders children in role='radiogroup'", () => {
    render(
      <RadioGroup name="payment" value="ONLINE">
        <RadioGroup.Item value="ONLINE" label="Trực tuyến" />
        <RadioGroup.Item value="COD" label="Tiền mặt" />
      </RadioGroup>,
    );

    expect(screen.getByRole("radiogroup")).toBeInTheDocument();
    expect(screen.getByLabelText("Trực tuyến")).toBeChecked();
    expect(screen.getByLabelText("Tiền mặt")).not.toBeChecked();
  });

  it("calls onChange when an unselected option card is clicked", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <RadioGroup name="payment" value="ONLINE" onChange={handleChange}>
        <RadioGroup.Item
          value="ONLINE"
          label="Trực tuyến"
          description="Giữ hàng 15 phút"
        />
        <RadioGroup.Item
          value="COD"
          label="Tiền mặt"
          description="Thanh toán khi nhận"
        />
      </RadioGroup>,
    );

    const codOption = screen.getByText("Tiền mặt");
    await user.click(codOption);

    expect(handleChange).toHaveBeenCalledWith("COD");
  });

  it("renders badge and description inside RadioGroup.Item", () => {
    render(
      <RadioGroup name="address" value="addr_1">
        <RadioGroup.Item
          value="addr_1"
          label="Nhà riêng"
          description="123 Đường A, Phường B"
          badge={<span data-testid="badge">Mặc định</span>}
        />
      </RadioGroup>,
    );

    expect(screen.getByText("Nhà riêng")).toBeInTheDocument();
    expect(screen.getByText("123 Đường A, Phường B")).toBeInTheDocument();
    expect(screen.getByTestId("badge")).toBeInTheDocument();
  });

  it("respects disabled state on RadioGroup and individual items", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <RadioGroup name="payment" value="ONLINE" onChange={handleChange}>
        <RadioGroup.Item value="ONLINE" label="Trực tuyến" />
        <RadioGroup.Item value="COD" label="Tiền mặt" disabled />
      </RadioGroup>,
    );

    const codRadio = screen.getByLabelText("Tiền mặt");
    expect(codRadio).toBeDisabled();

    await user.click(codRadio);
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("throws error if RadioGroup.Item is rendered outside RadioGroup", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<RadioGroup.Item value="x" label="Lỗi" />)).toThrow(
      "<RadioGroup.Item> must be used within <RadioGroup>",
    );
    spy.mockRestore();
  });

  it("renders RadioGroup.Pill items with swatch and handles selection", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <RadioGroup name="sku" value="sku_1" onChange={handleChange}>
        <RadioGroup.Pill value="sku_1" label="Đen" swatch="#000000" />
        <RadioGroup.Pill value="sku_2" label="Trắng" swatch="#ffffff" soldOut />
      </RadioGroup>,
    );

    const blackPill = screen.getByLabelText("Đen");
    const whitePill = screen.getByLabelText("Trắng - Hết hàng");

    expect(blackPill).toBeChecked();
    expect(whitePill).not.toBeChecked();
    expect(screen.getByText("· Hết hàng")).toBeInTheDocument();

    await user.click(screen.getByText("Trắng"));
    expect(handleChange).toHaveBeenCalledWith("sku_2");
  });

  it("throws error if RadioGroup.Pill is rendered outside RadioGroup", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<RadioGroup.Pill value="x" label="Lỗi" />)).toThrow(
      "<RadioGroup.Pill> must be used within <RadioGroup>",
    );
    spy.mockRestore();
  });
});
