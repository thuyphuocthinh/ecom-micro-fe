import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Textarea } from "./Textarea";

describe("Textarea (AC-15)", () => {
  it("renders a real HTMLTextAreaElement with TextField design classes", () => {
    render(<Textarea aria-label="Nội dung" placeholder="Nhập câu hỏi..." />);

    const el = screen.getByLabelText("Nội dung");
    expect(el).toBeInstanceOf(HTMLTextAreaElement);
    expect(el.className).toContain("rounded-control");
    expect(el.className).toContain("border-field-border");
    expect(el.className).toContain("placeholder:text-placeholder");
  });

  it("forwards React 19 ref cleanly (object and callback ref)", async () => {
    const objRef = createRef<HTMLTextAreaElement>();
    let cbNode: HTMLTextAreaElement | null = null;
    const { rerender } = render(<Textarea aria-label="Ghi chú" ref={objRef} />);
    expect(objRef.current).toBeInstanceOf(HTMLTextAreaElement);

    rerender(
      <Textarea
        aria-label="Ghi chú"
        ref={(node) => {
          cbNode = node;
        }}
      />,
    );
    expect(cbNode).toBeInstanceOf(HTMLTextAreaElement);

    await userEvent.type(screen.getByLabelText("Ghi chú"), "Xin chào");
    expect(screen.getByLabelText("Ghi chú")).toHaveValue("Xin chào");
  });

  it("shows label and error message with aria-invalid", () => {
    render(<Textarea label="Tin nhắn" error="Không được để trống" />);

    const el = screen.getByLabelText("Tin nhắn");
    expect(el).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Không được để trống")).toHaveAttribute(
      "aria-live",
      "polite",
    );
  });

  it("supports compact size='sm' without falling back to default 15px font size", () => {
    render(<Textarea aria-label="Chat" size="sm" />);

    const el = screen.getByLabelText("Chat");
    expect(el.className).toContain("min-h-11");
    expect(el.className).toContain("text-[13.5px]");
    expect(el.className).not.toContain("text-[15px]");
  });
});
