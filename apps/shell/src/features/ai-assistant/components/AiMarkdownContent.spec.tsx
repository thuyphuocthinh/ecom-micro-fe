import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { AiMarkdownContent } from "./AiMarkdownContent.tsx";

describe("AiMarkdownContent", () => {
  it("renders GFM tables, lists, internal SPA links with navigation callback, and safe external links", async () => {
    const onNavigate = vi.fn();
    const markdown = [
      "| Sản phẩm | Giá |",
      "| --- | --- |",
      "| Áo Hoodie | 250.000đ |",
      "",
      "- [Đi tới Thanh toán](/checkout)",
      "- [Xem chính sách](https://example.com/policy)",
      "- [Link nguy hiểm](javascript:alert(1))",
    ].join("\n");

    render(
      <MemoryRouter>
        <AiMarkdownContent content={markdown} onNavigate={onNavigate} />
      </MemoryRouter>,
    );

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("Áo Hoodie")).toBeInTheDocument();
    expect(screen.getByText("250.000đ")).toBeInTheDocument();

    const internalLink = screen.getByRole("link", {
      name: "Đi tới Thanh toán",
    });
    expect(internalLink).toHaveAttribute("href", "/checkout");
    await userEvent.click(internalLink);
    expect(onNavigate).toHaveBeenCalledTimes(1);

    const externalLink = screen.getByRole("link", { name: "Xem chính sách" });
    expect(externalLink).toHaveAttribute("target", "_blank");
    expect(externalLink).toHaveAttribute("rel", "noopener noreferrer");

    expect(
      screen.queryByRole("link", { name: "Link nguy hiểm" }),
    ).not.toBeInTheDocument();
  });

  it("renders safe markdown images and drops unsafe image schemes", () => {
    render(
      <MemoryRouter>
        <AiMarkdownContent
          content={
            "![Áo thun](https://cdn.example.com/shirt.jpg)\n![XSS](javascript:alert(1))"
          }
        />
      </MemoryRouter>,
    );

    const img = screen.getByRole("img", { name: "Áo thun" });
    expect(img).toHaveAttribute("src", "https://cdn.example.com/shirt.jpg");
    expect(screen.queryByRole("img", { name: "XSS" })).not.toBeInTheDocument();
  });
});
