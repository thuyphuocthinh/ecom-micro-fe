import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { Checkbox } from "./Checkbox.tsx";

describe("Checkbox", () => {
  it("associates label with the hidden input", () => {
    render(<Checkbox label="Ghi nhớ đăng nhập" />);
    const checkbox = screen.getByLabelText("Ghi nhớ đăng nhập");
    expect(checkbox).toBeInstanceOf(HTMLInputElement);
    expect(checkbox).toHaveAttribute("type", "checkbox");
  });

  it("toggles checked state when clicked", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<Checkbox label="Đồng ý điều khoản" onChange={handleChange} />);

    const checkbox = screen.getByLabelText("Đồng ý điều khoản");
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(handleChange).toHaveBeenCalled();
  });

  it("renders hint and ties it to input via aria-describedby", () => {
    render(<Checkbox label="Thông báo" hint="Nhận tin tức ưu đãi hàng tuần" />);
    const checkbox = screen.getByLabelText("Thông báo");
    const hint = screen.getByText("Nhận tin tức ưu đãi hàng tuần");

    expect(checkbox.getAttribute("aria-describedby")).toContain(hint.id);
  });

  it("renders error and marks input as aria-invalid", () => {
    render(
      <Checkbox label="Chính sách" error="Vui lòng chấp nhận điều khoản" />,
    );
    const checkbox = screen.getByLabelText("Chính sách");
    const errorMsg = screen.getByRole("alert");

    expect(checkbox).toHaveAttribute("aria-invalid", "true");
    expect(errorMsg).toHaveTextContent("Vui lòng chấp nhận điều khoản");
    expect(checkbox.getAttribute("aria-describedby")).toContain(errorMsg.id);
  });

  it("supports disabled state", async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<Checkbox label="Khóa" disabled onChange={handleChange} />);

    const checkbox = screen.getByLabelText("Khóa");
    expect(checkbox).toBeDisabled();

    await user.click(checkbox);
    expect(checkbox).not.toBeChecked();
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("supports indeterminate state", () => {
    const { container } = render(
      <Checkbox label="Chọn tất cả" indeterminate />,
    );
    const checkbox = screen.getByLabelText("Chọn tất cả");
    expect(checkbox).not.toBeChecked();
    // Icon minus is present
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("works with react-hook-form ref registration", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    function Form() {
      const { register, handleSubmit } = useForm<{ agreed: boolean }>({
        defaultValues: { agreed: false },
      });
      return (
        <form onSubmit={handleSubmit(onSubmit)}>
          <Checkbox label="Tôi đồng ý" {...register("agreed")} />
          <button type="submit">Submit</button>
        </form>
      );
    }

    render(<Form />);
    const checkbox = screen.getByLabelText("Tôi đồng ý");
    await user.click(checkbox);
    await user.click(screen.getByText("Submit"));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ agreed: true }),
      expect.anything(),
    );
  });

  it("renders check icon with scale-100 when checked={true}", () => {
    const { container } = render(
      <Checkbox label="Active" checked={true} readOnly />,
    );
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg?.className.baseVal || svg?.getAttribute("class")).toContain(
      "scale-100",
    );
    expect(svg?.className.baseVal || svg?.getAttribute("class")).toContain(
      "opacity-100",
    );
  });

  it("renders check icon with scale-0 when checked={false}", () => {
    const { container } = render(
      <Checkbox label="Inactive" checked={false} readOnly />,
    );
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg?.className.baseVal || svg?.getAttribute("class")).toContain(
      "scale-0",
    );
  });
});
