import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSmoothStreamedText } from "./useSmoothStreamedText.ts";

describe("useSmoothStreamedText", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders historical messages immediately without typewriter delay", () => {
    const { result } = renderHook(() =>
      useSmoothStreamedText("Xin chào quý khách!", false),
    );
    expect(result.current).toBe("Xin chào quý khách!");
  });

  it("reveals active streaming text progressively and finishes cleanly after stream ends", () => {
    const fullText = "Đây là gợi ý sản phẩm phù hợp với bạn.";
    const { result, rerender } = renderHook(
      ({ text, active }: { text: string; active: boolean }) =>
        useSmoothStreamedText(text, active),
      { initialProps: { text: fullText, active: true } },
    );

    expect(result.current).toBe("");

    act(() => {
      vi.advanceTimersByTime(48);
    });
    expect(result.current.length).toBeGreaterThan(0);
    expect(result.current.length).toBeLessThan(fullText.length);

    rerender({ text: fullText, active: false });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(result.current).toBe(fullText);
  });
});
