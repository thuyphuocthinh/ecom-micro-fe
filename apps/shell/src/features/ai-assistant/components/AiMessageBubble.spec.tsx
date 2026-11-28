import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { AiMessageBubble } from "./AiMessageBubble.tsx";

describe("AiMessageBubble", () => {
  it("renders compact retry icon button with hover tooltip on error messages", async () => {
    const onRetryReset = vi.fn();

    render(
      <MemoryRouter>
        <AiMessageBubble
          message={{
            id: "err-1",
            role: "assistant",
            content: "",
            errorMessage: "Hệ thống đang bận, hãy thử lại sau.",
          }}
          isSignedIn={false}
          isLast
          isStreaming={false}
          onSelectStarter={vi.fn()}
          onRetryReset={onRetryReset}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Chưa gửi được tin nhắn")).toBeInTheDocument();
    expect(screen.queryByText("Bắt đầu lại")).not.toBeInTheDocument();

    const retryButton = screen.getByRole("button", { name: "Thử lại" });
    expect(retryButton.className).toContain("size-8");
    expect(retryButton.className).toContain("rounded-full");
    expect(retryButton.querySelector("svg")).toBeInTheDocument();

    await userEvent.hover(retryButton);
    await waitFor(() => {
      expect(screen.getByRole("tooltip")).toHaveTextContent("Thử lại");
    });

    await userEvent.click(retryButton);
    expect(onRetryReset).toHaveBeenCalledTimes(1);
  });
});
