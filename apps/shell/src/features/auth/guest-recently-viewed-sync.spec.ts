import { beforeEach, describe, expect, it, vi } from "vitest";
import { RECENTLY_VIEWED_STORAGE_KEY, readRecentlyViewedIds } from "@ecom/api";
import { catalogService } from "@/services/catalog.service.ts";
import { syncGuestRecentlyViewed } from "./guest-recently-viewed-sync.ts";

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  localStorage.clear();
});

describe("syncGuestRecentlyViewed", () => {
  it("skips sync when guest storage is empty", async () => {
    const spy = vi.spyOn(catalogService, "syncRecentlyViewed");

    await syncGuestRecentlyViewed();

    expect(spy).not.toHaveBeenCalled();
  });

  it("syncs guest product IDs and clears localStorage on success", async () => {
    localStorage.setItem(
      RECENTLY_VIEWED_STORAGE_KEY,
      JSON.stringify(["p2", "p1"]),
    );
    const spy = vi
      .spyOn(catalogService, "syncRecentlyViewed")
      .mockResolvedValue(undefined);

    await syncGuestRecentlyViewed();

    expect(spy).toHaveBeenCalledWith(["p2", "p1"]);
    expect(readRecentlyViewedIds()).toEqual([]);
  });

  it("keeps guest IDs intact and resolves quietly when API fails", async () => {
    localStorage.setItem(
      RECENTLY_VIEWED_STORAGE_KEY,
      JSON.stringify(["p2", "p1"]),
    );
    vi.spyOn(catalogService, "syncRecentlyViewed").mockRejectedValue(
      new Error("network error"),
    );

    await expect(syncGuestRecentlyViewed()).resolves.toBeUndefined();
    expect(readRecentlyViewedIds()).toEqual(["p2", "p1"]);
  });

  it("deduplicates concurrent calls into a single in-flight request", async () => {
    localStorage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(["p1"]));
    let resolveSync!: () => void;
    const spy = vi
      .spyOn(catalogService, "syncRecentlyViewed")
      .mockImplementation(
        () =>
          new Promise<void>((resolve) => {
            resolveSync = resolve;
          }),
      );

    const first = syncGuestRecentlyViewed();
    const second = syncGuestRecentlyViewed();
    expect(spy).toHaveBeenCalledTimes(1);

    resolveSync();
    await Promise.all([first, second]);
    expect(readRecentlyViewedIds()).toEqual([]);
  });
});
