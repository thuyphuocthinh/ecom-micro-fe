import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { NewAddressForm } from "./NewAddressForm";
import type { Province, Ward } from "@/types";

const mockProvinces: Province[] = [
  { code: "01", name: "Hà Nội", fullName: "Thành phố Hà Nội", type: "CITY" },
  {
    code: "79",
    name: "Hồ Chí Minh",
    fullName: "Thành phố Hồ Chí Minh",
    type: "CITY",
  },
];

const mockWards: Ward[] = [
  { code: "001", name: "Phúc Xá", fullName: "Phường Phúc Xá", type: "WARD" },
  {
    code: "002",
    name: "Trúc Bạch",
    fullName: "Phường Trúc Bạch",
    type: "WARD",
  },
];

describe("NewAddressForm", () => {
  const defaultFormData = {
    recipientName: "",
    phone: "",
    provinceCode: "",
    wardCode: "",
    street: "",
  };

  it("renders all form fields with proper labels and placeholders", () => {
    render(
      <NewAddressForm
        formData={defaultFormData}
        onChange={vi.fn()}
        provinces={mockProvinces}
        wards={[]}
      />,
    );

    expect(screen.getByLabelText("Họ và tên người nhận")).toBeInTheDocument();
    expect(screen.getByLabelText("Số điện thoại")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Tỉnh, thành phố" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Phường, xã" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Số nhà, tên đường")).toBeInTheDocument();
  });

  it("shows validation error on touch/blur for invalid phone and empty name", async () => {
    const user = userEvent.setup();
    render(
      <NewAddressForm
        formData={defaultFormData}
        onChange={vi.fn()}
        provinces={mockProvinces}
        wards={[]}
      />,
    );

    const nameInput = screen.getByLabelText("Họ và tên người nhận");
    const phoneInput = screen.getByLabelText("Số điện thoại");

    // Type invalid phone and blur
    await user.type(phoneInput, "12345");
    await user.tab();

    await waitFor(() => {
      expect(
        screen.getByText(
          "Số điện thoại không hợp lệ (10 chữ số, bắt đầu bằng 0)",
        ),
      ).toBeInTheDocument();
    });

    // Touch name input and blur without value
    await user.click(nameInput);
    await user.tab();

    await waitFor(() => {
      expect(
        screen.getByText("Vui lòng nhập họ và tên người nhận"),
      ).toBeInTheDocument();
    });
  });

  it("calls onChange with updated field values when typing recipientName, phone and street", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <NewAddressForm
        formData={defaultFormData}
        onChange={handleChange}
        provinces={mockProvinces}
        wards={[]}
      />,
    );

    const nameInput = screen.getByLabelText("Họ và tên người nhận");
    await user.type(nameInput, "A");
    expect(handleChange).toHaveBeenCalledWith({ recipientName: "A" });

    const phoneInput = screen.getByLabelText("Số điện thoại");
    await user.type(phoneInput, "0");
    expect(handleChange).toHaveBeenCalledWith({ phone: "0" });

    const streetInput = screen.getByLabelText("Số nhà, tên đường");
    await user.type(streetInput, "1");
    expect(handleChange).toHaveBeenCalledWith({ street: "1" });
  });

  it("calls onChange and resets wardCode when a new province is selected", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <NewAddressForm
        formData={{ ...defaultFormData, provinceCode: "01", wardCode: "001" }}
        onChange={handleChange}
        provinces={mockProvinces}
        wards={mockWards}
      />,
    );

    const provinceBtn = screen.getByRole("button", { name: "Tỉnh, thành phố" });
    await user.click(provinceBtn);

    const hcmOption = await screen.findByRole("option", {
      name: "Thành phố Hồ Chí Minh",
    });
    await user.click(hcmOption);

    expect(handleChange).toHaveBeenCalledWith({
      provinceCode: "79",
      wardCode: "",
    });
  });

  it("disables ward dropdown when no province is selected, and displays loading text when isLoadingWards is true", () => {
    const { rerender } = render(
      <NewAddressForm
        formData={defaultFormData}
        onChange={vi.fn()}
        provinces={mockProvinces}
        wards={[]}
        isLoadingWards={false}
      />,
    );

    const wardBtn = screen.getByRole("button", { name: "Phường, xã" });
    expect(wardBtn).toBeDisabled();

    // Rerender with province chosen and isLoadingWards = true
    rerender(
      <NewAddressForm
        formData={{ ...defaultFormData, provinceCode: "01" }}
        onChange={vi.fn()}
        provinces={mockProvinces}
        wards={[]}
        isLoadingWards={true}
      />,
    );

    expect(screen.getByRole("button", { name: "Phường, xã" })).toBeDisabled();
    expect(screen.getByText("Đang tải…")).toBeInTheDocument();
  });

  it("allows selecting a ward when province is selected and wards are available", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <NewAddressForm
        formData={{ ...defaultFormData, provinceCode: "01" }}
        onChange={handleChange}
        provinces={mockProvinces}
        wards={mockWards}
        isLoadingWards={false}
      />,
    );

    const wardBtn = screen.getByRole("button", { name: "Phường, xã" });
    expect(wardBtn).not.toBeDisabled();

    await user.click(wardBtn);
    const wardOption = await screen.findByRole("option", {
      name: "Phường Trúc Bạch",
    });
    await user.click(wardOption);

    expect(handleChange).toHaveBeenCalledWith({ wardCode: "002" });
  });
});
