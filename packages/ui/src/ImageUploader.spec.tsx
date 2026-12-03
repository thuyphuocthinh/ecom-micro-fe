import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ImageUploader } from "./ImageUploader";

describe("ImageUploader (@ecom/ui)", () => {
  it("uploads multiple images, validates type/size, and supports removing attachments", async () => {
    const user = userEvent.setup();
    const onUpload = vi
      .fn<(file: File) => Promise<string>>()
      .mockResolvedValueOnce("https://cdn.example.com/1.webp")
      .mockResolvedValueOnce("https://cdn.example.com/2.webp");
    const onChange = vi.fn();

    const { container, rerender } = render(
      <ImageUploader
        urls={[]}
        onChange={onChange}
        onUpload={onUpload}
        maxCount={5}
      />,
    );

    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;

    const badFile = new File(["text"], "doc.txt", { type: "text/plain" });
    await user.upload(input, badFile);
    expect(onUpload).not.toHaveBeenCalled();

    const file1 = new File([new Uint8Array([1, 2])], "1.webp", {
      type: "image/webp",
    });
    const file2 = new File([new Uint8Array([3, 4])], "2.webp", {
      type: "image/webp",
    });

    await user.upload(input, [file1, file2]);
    expect(onUpload).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenCalledWith([
      "https://cdn.example.com/1.webp",
      "https://cdn.example.com/2.webp",
    ]);

    rerender(
      <ImageUploader
        urls={[
          "https://cdn.example.com/1.webp",
          "https://cdn.example.com/2.webp",
        ]}
        onChange={onChange}
        onUpload={onUpload}
        maxCount={5}
      />,
    );

    expect(screen.getByText("Đính kèm ảnh (2/5)")).toBeInTheDocument();
    const removeButtons = screen.getAllByRole("button", {
      name: "Gỡ ảnh đính kèm",
    });
    await user.click(removeButtons[0]);
    expect(onChange).toHaveBeenLastCalledWith([
      "https://cdn.example.com/2.webp",
    ]);
  });
});
