import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AiChatComposer } from "./AiChatComposer.tsx";

describe("AiChatComposer (AC-3)", () => {
  it("submits on Enter and inserts newline on Shift+Enter without submitting", async () => {
    const onSubmit = vi.fn();
    render(<AiChatComposer onSubmit={onSubmit} />);

    const textarea = screen.getByLabelText("Nội dung tin nhắn gửi trợ lý");
    await userEvent.type(textarea, "Dòng 1{Shift>}{Enter}{/Shift}Dòng 2");

    expect(onSubmit).not.toHaveBeenCalled();
    expect(textarea).toHaveValue("Dòng 1\nDòng 2");

    await userEvent.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledWith("Dòng 1\nDòng 2");
    expect(textarea).toHaveValue("");
  });

  it("uses compact 13.5px font, 44px base height, and hides vertical scrollbar at rest", () => {
    render(<AiChatComposer onSubmit={vi.fn()} />);

    const textarea = screen.getByLabelText("Nội dung tin nhắn gửi trợ lý");
    expect(textarea.className).toContain("text-[13.5px]");
    expect(textarea.className).toContain("min-h-11");
    expect(textarea.className).not.toContain("text-[15px]");
    expect(textarea.className).toContain("overflow-y-hidden");
    expect(textarea.className).not.toContain("overflow-y-auto");
  });

  it("shows stop button when streaming and invokes onStop on click", async () => {
    const user = userEvent.setup();
    const onStop = vi.fn();

    render(<AiChatComposer onSubmit={vi.fn()} isStreaming onStop={onStop} />);

    expect(
      screen.queryByRole("button", { name: "Gửi tin nhắn" }),
    ).not.toBeInTheDocument();

    const stopBtn = screen.getByRole("button", { name: "Dừng phản hồi" });
    await user.click(stopBtn);

    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("hides attach image button for guests and uploads/submits image URLs when enabled", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const onUploadImage = vi
      .fn<(file: File) => Promise<string>>()
      .mockResolvedValue("https://cdn.example.com/uploaded.webp");

    const { rerender, container } = render(
      <AiChatComposer onSubmit={onSubmit} canAttachImages={false} />,
    );
    expect(
      screen.queryByRole("button", { name: "Đính kèm ảnh" }),
    ).not.toBeInTheDocument();

    rerender(
      <AiChatComposer
        onSubmit={onSubmit}
        canAttachImages
        onUploadImage={onUploadImage}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Đính kèm ảnh" }),
    ).toBeInTheDocument();

    const fileInput = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const file = new File([new Uint8Array([1, 2, 3])], "shoe.webp", {
      type: "image/webp",
    });
    await user.upload(fileInput, file);

    expect(onUploadImage).toHaveBeenCalledWith(file);
    expect(await screen.findByAltText("Ảnh sắp gửi")).toHaveAttribute(
      "src",
      "https://cdn.example.com/uploaded.webp",
    );

    const textarea = screen.getByLabelText("Nội dung tin nhắn gửi trợ lý");
    await user.type(textarea, "Tìm đôi giày giống ảnh{Enter}");
    expect(onSubmit).toHaveBeenCalledWith("Tìm đôi giày giống ảnh", [
      "https://cdn.example.com/uploaded.webp",
    ]);
  });
});
