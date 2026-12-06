import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  RECENTLY_VIEWED_MAX_ITEMS,
  RECENTLY_VIEWED_STORAGE_KEY,
  clearRecentlyViewedIds,
  readRecentlyViewedIds,
  recordRecentlyViewedId,
  subscribeRecentlyViewedIds,
} from "./recently-viewed";

function createFakeStorage() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

describe("recently-viewed localStorage helpers", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns empty array safely when localStorage/window are unavailable (SSR)", () => {
    vi.stubGlobal("localStorage", undefined);
    vi.stubGlobal("window", undefined);

    expect(readRecentlyViewedIds()).toEqual([]);
    expect(recordRecentlyViewedId("p1")).toEqual(["p1"]);
    expect(() => clearRecentlyViewedIds()).not.toThrow();
    expect(subscribeRecentlyViewedIds(() => {})()).toBeUndefined();
  });

  it("recovers from invalid JSON and normalizes stored IDs (trim, dedup, max 20)", () => {
    const storage = createFakeStorage();
    vi.stubGlobal("localStorage", storage);

    storage.setItem(RECENTLY_VIEWED_STORAGE_KEY, "{broken json");
    expect(readRecentlyViewedIds()).toEqual([]);

    storage.setItem(
      RECENTLY_VIEWED_STORAGE_KEY,
      JSON.stringify([
        " p1 ",
        123,
        "",
        "p2",
        "p1",
        ...Array.from({ length: 25 }, (_, i) => `extra-${i}`),
      ]),
    );
    const ids = readRecentlyViewedIds();
    expect(ids).toHaveLength(RECENTLY_VIEWED_MAX_ITEMS);
    expect(ids.slice(0, 3)).toEqual(["p1", "p2", "extra-0"]);
  });

  it("recordRecentlyViewedId moves duplicates to front, ignores blanks, and caps at 20", () => {
    const storage = createFakeStorage();
    const eventTarget = new EventTarget();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("window", eventTarget);

    for (let i = 1; i <= 22; i += 1) {
      recordRecentlyViewedId(`p-${i}`);
    }
    const stored = readRecentlyViewedIds();
    expect(stored).toHaveLength(RECENTLY_VIEWED_MAX_ITEMS);
    expect(stored[0]).toBe("p-22");
    expect(stored).not.toContain("p-1");
    expect(stored).not.toContain("p-2");

    // Re-viewing an older item moves it back to index 0
    const updated = recordRecentlyViewedId(" p-5 ");
    expect(updated[0]).toBe("p-5");
    expect(updated.filter((id) => id === "p-5")).toHaveLength(1);

    // Blank ID is ignored
    expect(recordRecentlyViewedId("   ")).toEqual(updated);
  });

  it("clearRecentlyViewedIds clears storage and subscribeRecentlyViewedIds notifies on changes & storage events", () => {
    const storage = createFakeStorage();
    const eventTarget = new EventTarget();
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("window", eventTarget);

    const listener = vi.fn();
    const unsubscribe = subscribeRecentlyViewedIds(listener);

    recordRecentlyViewedId("p-1");
    expect(listener).toHaveBeenCalledTimes(1);

    clearRecentlyViewedIds();
    expect(readRecentlyViewedIds()).toEqual([]);
    expect(listener).toHaveBeenCalledTimes(2);

    // Cross-tab storage event on matching key
    const matchingEvent = Object.assign(new Event("storage"), {
      key: RECENTLY_VIEWED_STORAGE_KEY,
    });
    eventTarget.dispatchEvent(matchingEvent);
    expect(listener).toHaveBeenCalledTimes(3);

    // Storage event for unrelated key should be ignored
    const unrelatedEvent = Object.assign(new Event("storage"), {
      key: "unrelated_key",
    });
    eventTarget.dispatchEvent(unrelatedEvent);
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    recordRecentlyViewedId("p-2");
    expect(listener).toHaveBeenCalledTimes(3);
  });
});
