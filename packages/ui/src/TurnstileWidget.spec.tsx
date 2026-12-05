import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { TurnstileWidget } from "./TurnstileWidget";
import { resetTurnstileScriptLoader } from "./turnstile-script";

describe("TurnstileWidget", () => {
  const mockRender = vi.fn();
  const mockReset = vi.fn();
  const mockRemove = vi.fn();

  beforeEach(() => {
    resetTurnstileScriptLoader();
    mockRender.mockReset().mockReturnValue("widget-1");
    mockReset.mockReset();
    mockRemove.mockReset();
    window.turnstile = {
      render: mockRender,
      reset: mockReset,
      remove: mockRemove,
    };
  });

  afterEach(() => {
    delete window.turnstile;
  });

  it("renders nothing when siteKey is empty", () => {
    const { container } = render(
      <TurnstileWidget siteKey="" onVerify={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("renders Turnstile widget, invokes callbacks, resets on resetKey change, and removes on unmount", async () => {
    const onVerify = vi.fn();
    const onExpire = vi.fn();

    const { rerender, unmount } = render(
      <TurnstileWidget
        siteKey="1x00000000000000000000AA"
        action="login"
        resetKey={0}
        onVerify={onVerify}
        onExpire={onExpire}
      />,
    );

    await waitFor(() => {
      expect(mockRender).toHaveBeenCalledOnce();
    });

    const renderOpts = mockRender.mock.calls[0][1];
    expect(renderOpts.sitekey).toBe("1x00000000000000000000AA");
    expect(renderOpts.action).toBe("login");
    expect(renderOpts.size).toBe("flexible");

    renderOpts.callback("cf-token-abc");
    expect(onVerify).toHaveBeenCalledWith("cf-token-abc");

    renderOpts["expired-callback"]();
    expect(onExpire).toHaveBeenCalledOnce();

    rerender(
      <TurnstileWidget
        siteKey="1x00000000000000000000AA"
        action="login"
        resetKey={1}
        onVerify={onVerify}
        onExpire={onExpire}
      />,
    );
    expect(mockReset).toHaveBeenCalledWith("widget-1");

    unmount();
    expect(mockRemove).toHaveBeenCalledWith("widget-1");
  });

  it("shows loading indicator before script resolves", () => {
    delete window.turnstile;
    render(
      <TurnstileWidget siteKey="1x00000000000000000000AA" onVerify={vi.fn()} />,
    );
    expect(screen.getByText("Đang xác minh trình duyệt…")).toBeInTheDocument();
  });
});
