import { describe, it, expect } from "vitest";
import { resolveVoucherListState } from "./voucher-state";

describe("resolveVoucherListState", () => {
  it("returns 'idle' when list has not been requested", () => {
    expect(resolveVoucherListState(false, false, false)).toBe("idle");
    expect(resolveVoucherListState(false, true, true)).toBe("idle");
  });

  it("returns 'error' when list is requested and query has an error", () => {
    expect(resolveVoucherListState(true, true, false)).toBe("error");
    expect(resolveVoucherListState(true, true, true)).toBe("error");
  });

  it("returns 'loading' when list is requested, no error, and query is fetching", () => {
    expect(resolveVoucherListState(true, false, true)).toBe("loading");
  });

  it("returns 'ready' when list is requested, no error, and query is done fetching", () => {
    expect(resolveVoucherListState(true, false, false)).toBe("ready");
  });
});
