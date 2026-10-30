import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { PriceRangeFilter } from "./PriceRangeFilter";

describe("PriceRangeFilter", () => {
  it("renders with default inputs and presets", () => {
    render(<PriceRangeFilter onApply={vi.fn()} onClear={vi.fn()} />);

    expect(screen.getByText("Khoảng giá")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Từ ₫")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Đến ₫")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Áp dụng giá" }),
    ).toBeInTheDocument();
  });

  it("submits valid min and max prices using React Hook Form and Zod", async () => {
    const user = userEvent.setup();
    const handleApply = vi.fn();
    render(<PriceRangeFilter onApply={handleApply} onClear={vi.fn()} />);

    const minInput = screen.getByPlaceholderText("Từ ₫");
    const maxInput = screen.getByPlaceholderText("Đến ₫");
    const submitBtn = screen.getByRole("button", { name: "Áp dụng giá" });

    await user.type(minInput, "100000");
    await user.type(maxInput, "500000");
    await user.click(submitBtn);

    expect(handleApply).toHaveBeenCalledWith({
      minPrice: 100000,
      maxPrice: 500000,
    });
  });

  it("validates minPrice <= maxPrice via Zod schema and displays error alert", async () => {
    const user = userEvent.setup();
    const handleApply = vi.fn();
    render(<PriceRangeFilter onApply={handleApply} onClear={vi.fn()} />);

    const minInput = screen.getByPlaceholderText("Từ ₫");
    const maxInput = screen.getByPlaceholderText("Đến ₫");
    const submitBtn = screen.getByRole("button", { name: "Áp dụng giá" });

    await user.type(minInput, "800000");
    await user.type(maxInput, "200000");
    await user.click(submitBtn);

    expect(
      screen.getByText("Giá tối thiểu phải nhỏ hơn hoặc bằng giá tối đa"),
    ).toBeInTheDocument();
    expect(handleApply).not.toHaveBeenCalled();
  });

  it("clears inputs and errors when reset or clear button is clicked", async () => {
    const user = userEvent.setup();
    const handleClear = vi.fn();
    render(
      <PriceRangeFilter
        minPrice={100000}
        maxPrice={500000}
        onApply={vi.fn()}
        onClear={handleClear}
      />,
    );

    const clearBtn = screen.getByRole("button", { name: "Xóa" });
    await user.click(clearBtn);

    expect(handleClear).toHaveBeenCalled();
    expect(screen.getByPlaceholderText("Từ ₫")).toHaveValue(null);
    expect(screen.getByPlaceholderText("Đến ₫")).toHaveValue(null);
  });

  it("applies preset values when clicking a preset radio", async () => {
    const user = userEvent.setup();
    const handleApply = vi.fn();
    render(<PriceRangeFilter onApply={handleApply} onClear={vi.fn()} />);

    const presetOption = screen.getByLabelText("Dưới 500.000 ₫");
    await user.click(presetOption);

    expect(handleApply).toHaveBeenCalledWith({
      minPrice: undefined,
      maxPrice: 500000,
    });
  });

  it("submits undefined range when applying with completely empty inputs", async () => {
    const user = userEvent.setup();
    const handleApply = vi.fn();
    render(<PriceRangeFilter onApply={handleApply} onClear={vi.fn()} />);

    const submitBtn = screen.getByRole("button", { name: "Áp dụng giá" });
    await user.click(submitBtn);

    expect(handleApply).toHaveBeenCalledWith({
      minPrice: undefined,
      maxPrice: undefined,
    });
  });
});
