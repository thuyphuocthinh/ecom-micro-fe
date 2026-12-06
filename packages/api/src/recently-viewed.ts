export const RECENTLY_VIEWED_STORAGE_KEY = "ecom_recently_viewed_ids";
export const RECENTLY_VIEWED_MAX_ITEMS = 20;

const RECENTLY_VIEWED_CHANGED_EVENT = "ecom:recently-viewed:changed";

function normalizeIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= RECENTLY_VIEWED_MAX_ITEMS) break;
  }

  return result;
}

function dispatchChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(RECENTLY_VIEWED_CHANGED_EVENT));
}

export function readRecentlyViewedIds(): string[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY);
    if (!raw) return [];
    return normalizeIds(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function recordRecentlyViewedId(productId: string): string[] {
  const normalizedId = productId.trim();
  const current = readRecentlyViewedIds();
  if (!normalizedId) return current;

  const next = [
    normalizedId,
    ...current.filter((id) => id !== normalizedId),
  ].slice(0, RECENTLY_VIEWED_MAX_ITEMS);

  if (typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota/private-mode storage write failures.
    }
  }

  dispatchChanged();
  return next;
}

export function clearRecentlyViewedIds(): void {
  if (typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(RECENTLY_VIEWED_STORAGE_KEY);
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  }
  dispatchChanged();
}

export function subscribeRecentlyViewedIds(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onCustomChange = () => listener();
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === RECENTLY_VIEWED_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener(RECENTLY_VIEWED_CHANGED_EVENT, onCustomChange);
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener(RECENTLY_VIEWED_CHANGED_EVENT, onCustomChange);
    window.removeEventListener("storage", onStorage);
  };
}
