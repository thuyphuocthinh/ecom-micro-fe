import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProductSortSelect } from "./ProductSortSelect.tsx";

describe("ProductSortSelect", () => {
  it("renders with default options when no search query", () => {
    render(<ProductSortSelect value="newest" onChange={vi.fn()} />);

    expect(screen.getByText("Mới nhất")).toBeInTheDocument();
  });

  it("includes relevance option when hasSearchQuery is true", async () => {
    const user = userEvent.setup();
    render(
      <ProductSortSelect
        value="newest"
        onChange={vi.fn()}
        hasSearchQuery={true}
      />,
    );

    // Click trigger to open dropdown popover
    await user.click(screen.getByText("Mới nhất"));

    expect(screen.getByText("Liên quan nhất")).toBeInTheDocument();
  });

  it("triggers onChange when an option is selected", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<ProductSortSelect value="newest" onChange={handleChange} />);

    await user.click(screen.getByText("Mới nhất"));
    await user.click(screen.getByText("Giá thấp đến cao"));

    expect(handleChange).toHaveBeenCalledWith("price_asc");
  });
});
