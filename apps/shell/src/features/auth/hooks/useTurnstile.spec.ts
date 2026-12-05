import { describe, it, expect, afterEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useTurnstile } from "./useTurnstile.ts";

describe("useTurnstile", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reports isEnabled=false and isReady=true when VITE_TURNSTILE_SITE_KEY is unset", () => {
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "");
    const { result } = renderHook(() => useTurnstile());

    expect(result.current.isEnabled).toBe(false);
    expect(result.current.isReady).toBe(true);
  });

  it("tracks verification token and clears/increments resetKey on reset", () => {
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "1x00000000000000000000AA");
    const { result } = renderHook(() => useTurnstile());

    expect(result.current.isEnabled).toBe(true);
    expect(result.current.isReady).toBe(false);

    act(() => {
      result.current.onVerify("tok-1");
    });
    expect(result.current.isReady).toBe(true);
    expect(result.current.token).toBe("tok-1");

    act(() => {
      result.current.reset();
    });
    expect(result.current.token).toBe("");
    expect(result.current.isReady).toBe(false);
    expect(result.current.resetKey).toBe(1);
  });
});
