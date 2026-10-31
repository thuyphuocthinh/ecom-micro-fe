import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { Radio } from "./Radio.tsx";

describe("Radio", () => {
  it("associates label with the hidden input", () => {
    render(<Radio label="Thanh toán COD" value="COD" name="pay" />);
    const radio = screen.getByLabelText("Thanh toán COD");
    expect(radio).toBeInstanceOf(HTMLInputElement);
    expect(radio).toHaveAttribute("type", "radio");
    expect(radio).toHaveAttribute("value", "COD");
  });

  it("checks radio when clicked", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <Radio
        label="Online"
        value="ONLINE"
        name="pay"
        onChange={handleChange}
      />,
    );

    const radio = screen.getByLabelText("Online");
    expect(radio).not.toBeChecked();

    await user.click(radio);
    expect(radio).toBeChecked();
    expect(handleChange).toHaveBeenCalled();
  });

  it("renders hint and ties it via aria-describedby", () => {
    render(
      <Radio
        label="Chuyển khoản"
        value="BANK"
        name="pay"
        hint="Hỗ trợ mọi ngân hàng qua QR Code"
      />,
    );
    const radio = screen.getByLabelText("Chuyển khoản");
    const hint = screen.getByText("Hỗ trợ mọi ngân hàng qua QR Code");

    expect(radio.getAttribute("aria-describedby")).toContain(hint.id);
  });

  it("renders error and marks aria-invalid", () => {
    render(
      <Radio
        label="Ví điện tử"
        value="WALLET"
        name="pay"
        error="Hình thức tạm bảo trì"
      />,
    );
    const radio = screen.getByLabelText("Ví điện tử");
    const errorMsg = screen.getByRole("alert");

    expect(radio).toHaveAttribute("aria-invalid", "true");
    expect(errorMsg).toHaveTextContent("Hình thức tạm bảo trì");
    expect(radio.getAttribute("aria-describedby")).toContain(errorMsg.id);
  });

  it("supports disabled state", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <Radio
        label="Thẻ tín dụng"
        value="CC"
        disabled
        onChange={handleChange}
      />,
    );

    const radio = screen.getByLabelText("Thẻ tín dụng");
    expect(radio).toBeDisabled();

    await user.click(radio);
    expect(radio).not.toBeChecked();
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("works with react-hook-form ref registration", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    function Form() {
      const { register, handleSubmit } = useForm<{ paymentMethod: string }>({
        defaultValues: { paymentMethod: "COD" },
      });
      return (
        <form onSubmit={handleSubmit(onSubmit)}>
          <Radio label="COD" value="COD" {...register("paymentMethod")} />
          <Radio label="ONLINE" value="ONLINE" {...register("paymentMethod")} />
          <button type="submit">Submit</button>
        </form>
      );
    }

    render(<Form />);
    const onlineRadio = screen.getByLabelText("ONLINE");
    await user.click(onlineRadio);
    await user.click(screen.getByText("Submit"));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ paymentMethod: "ONLINE" }),
      expect.anything(),
    );
  });

  it("renders inner dot with scale-100 when checked={true}", () => {
    const { container } = render(
      <Radio label="Active" value="1" checked={true} readOnly />,
    );
    // Inner dot is the span with size-2.5 and bg-brand
    const innerDot = container.querySelector(".size-2\\.5");
    expect(innerDot).toBeInTheDocument();
    expect(innerDot?.className).toContain("scale-100");
    expect(innerDot?.className).toContain("opacity-100");
  });

  it("renders inner dot with scale-0 when checked={false}", () => {
    const { container } = render(
      <Radio label="Inactive" value="0" checked={false} readOnly />,
    );
    const innerDot = container.querySelector(".size-2\\.5");
    expect(innerDot).toBeInTheDocument();
    expect(innerDot?.className).toContain("scale-0");
  });
});
