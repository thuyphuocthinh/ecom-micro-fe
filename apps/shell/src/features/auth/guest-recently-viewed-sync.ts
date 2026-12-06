import { clearRecentlyViewedIds, readRecentlyViewedIds } from "@ecom/api";
import { catalogService } from "@/services/catalog.service.ts";

let running: Promise<void> | null = null;

/**
 * Syncs guest recently-viewed IDs in localStorage to Redis after sign-in,
 * matching `mergeGuestCart`'s single-flight and non-throwing guarantees.
 */
export function syncGuestRecentlyViewed(): Promise<void> {
  running ??= run().finally(() => {
    running = null;
  });
  return running;
}

async function run(): Promise<void> {
  const ids = readRecentlyViewedIds();
  if (ids.length === 0) return;

  try {
    await catalogService.syncRecentlyViewed(ids);
    clearRecentlyViewedIds();
  } catch {
    // Keep guest history intact for a future sync if Redis/network is unavailable.
  }
}
