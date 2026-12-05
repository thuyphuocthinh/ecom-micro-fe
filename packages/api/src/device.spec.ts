import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEVICE_ID_COOKIE_NAME,
  DEVICE_ID_STORAGE_KEY,
  getOrCreateDeviceId,
  resetMemoryDeviceId,
} from "./device";

function fakeBrowserEnv() {
  const data = new Map<string, string>();
  const storage = {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
  let cookieStore = "";
  const doc = {
    get cookie() {
      return cookieStore;
    },
    set cookie(assignment: string) {
      const [pair] = assignment.split(";");
      const eq = pair.indexOf("=");
      if (eq === -1) return;
      const key = pair.slice(0, eq).trim();
      const val = pair.slice(eq + 1).trim();
      const map = new Map<string, string>();
      for (const part of cookieStore.split(";")) {
        const trimmed = part.trim();
        if (!trimmed) continue;
        const idx = trimmed.indexOf("=");
        if (idx !== -1) map.set(trimmed.slice(0, idx), trimmed.slice(idx + 1));
      }
      if (!val || assignment.includes("max-age=0")) {
        map.delete(key);
      } else {
        map.set(key, val);
      }
      cookieStore = [...map.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
    },
  };

  vi.stubGlobal("window", { location: { protocol: "http:" } });
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("document", doc);

  return { storage, doc };
}

describe("getOrCreateDeviceId (AC-22)", () => {
  beforeEach(() => {
    resetMemoryDeviceId();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    resetMemoryDeviceId();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("returns empty string on SSR when window is undefined", () => {
    expect(getOrCreateDeviceId()).toBe("");
  });

  it("generates a UUID v4 via crypto.randomUUID, persists in localStorage, and syncs cookie on first call", () => {
    const { storage, doc } = fakeBrowserEnv();

    const first = getOrCreateDeviceId();
    const second = getOrCreateDeviceId();

    expect(first).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(second).toBe(first);
    expect(storage.getItem(DEVICE_ID_STORAGE_KEY)).toBe(first);
    expect(doc.cookie).toContain(`${DEVICE_ID_COOKIE_NAME}=${first}`);
  });

  it("hydrates localStorage from an existing valid cookie when storage is empty", () => {
    const { storage, doc } = fakeBrowserEnv();
    const persisted = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";
    doc.cookie = `${DEVICE_ID_COOKIE_NAME}=${persisted}; path=/; max-age=3600`;

    expect(getOrCreateDeviceId()).toBe(persisted);
    expect(storage.getItem(DEVICE_ID_STORAGE_KEY)).toBe(persisted);
  });

  it("replaces malformed localStorage/cookie values with a freshly generated ID", () => {
    const { storage, doc } = fakeBrowserEnv();
    storage.setItem(DEVICE_ID_STORAGE_KEY, "bad id");
    doc.cookie = `${DEVICE_ID_COOKIE_NAME}=too-short; path=/`;

    const regenerated = getOrCreateDeviceId();
    expect(regenerated).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
    expect(storage.getItem(DEVICE_ID_STORAGE_KEY)).toBe(regenerated);
  });

  it("falls back safely to an in-memory ID when localStorage throws", () => {
    const { doc } = fakeBrowserEnv();
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    });

    const first = getOrCreateDeviceId();
    expect(first).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
    doc.cookie = `${DEVICE_ID_COOKIE_NAME}=; path=/; max-age=0`;
    expect(getOrCreateDeviceId()).toBe(first);
  });
});
