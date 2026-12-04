import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { Footer } from "./Footer.tsx";
import { STORE_INFO, STORE_ROUTES } from "@/constants/store-info.ts";

describe("Footer", () => {
  it("links every shopping and support item to its dedicated route with no placeholders", () => {
    const { container } = render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "Đang giảm giá" })).toHaveAttribute(
      "href",
      STORE_ROUTES.SALE_PRODUCTS,
    );
    expect(
      screen.getByRole("link", { name: "Theo dõi đơn hàng" }),
    ).toHaveAttribute("href", STORE_ROUTES.ORDERS);
    expect(
      screen.getByRole("link", { name: "Chính sách đổi trả" }),
    ).toHaveAttribute("href", STORE_ROUTES.RETURNS_POLICY);
    expect(
      screen.getByRole("link", { name: "Phương thức thanh toán" }),
    ).toHaveAttribute("href", STORE_ROUTES.PAYMENT_METHODS);
    expect(
      screen.getByRole("link", { name: /Trung tâm liên hệ/i }),
    ).toHaveAttribute("href", STORE_ROUTES.CONTACT);

    expect(
      screen.getByRole("link", { name: STORE_INFO.hotlineDisplay }),
    ).toHaveAttribute("href", STORE_INFO.hotlineHref);
    expect(
      screen.getByRole("link", { name: STORE_INFO.supportEmail }),
    ).toHaveAttribute("href", STORE_INFO.supportEmailHref);
    expect(screen.getByText(STORE_INFO.workingHours)).toBeInTheDocument();

    expect(container.textContent).not.toContain("[Hotline của cửa hàng]");
    expect(container.textContent).not.toContain("[Email hỗ trợ]");
    expect(container.textContent).not.toContain("[Giờ làm việc]");
  });
});
