import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AI_GUEST_ID_STORAGE_KEY,
  AI_SSE_HEADERS,
} from "../constants/ai-assistant.constants.ts";
import {
  buildGuestHeaders,
  generateGuestId,
  getOrCreateGuestId,
  resetMemoryGuestId,
} from "./guest-id.ts";

describe("guest-id utils", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    resetMemoryGuestId();
  });

  it("returns undefined headers when authenticated", () => {
    expect(buildGuestHeaders(true)).toBeUndefined();
  });

  it("persists and reuses guest ID via sessionStorage", () => {
    const first = getOrCreateGuestId();
    expect(first).toBeTruthy();
    expect(sessionStorage.getItem(AI_GUEST_ID_STORAGE_KEY)).toBe(first);

    const second = getOrCreateGuestId();
    expect(second).toBe(first);
    expect(buildGuestHeaders(false)).toEqual({
      [AI_SSE_HEADERS.GUEST_ID]: first,
    });
  });

  it("uses an existing guest ID already stored in sessionStorage", () => {
    sessionStorage.setItem(AI_GUEST_ID_STORAGE_KEY, "guest-persisted-1");
    expect(getOrCreateGuestId()).toBe("guest-persisted-1");
    expect(buildGuestHeaders(false)).toEqual({
      [AI_SSE_HEADERS.GUEST_ID]: "guest-persisted-1",
    });
  });

  it("falls back to a stable in-memory guest ID when sessionStorage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Storage blocked");
    });

    const first = getOrCreateGuestId();
    const second = getOrCreateGuestId();
    expect(first).toBeTruthy();
    expect(second).toBe(first);
  });

  it("falls back to timestamp/random guest ID when crypto.randomUUID is unavailable", () => {
    vi.stubGlobal("crypto", undefined);
    try {
      expect(generateGuestId()).toMatch(/^guest_[a-z0-9]+_[a-z0-9]+$/);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
