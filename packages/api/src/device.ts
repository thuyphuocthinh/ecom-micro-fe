export const DEVICE_ID_STORAGE_KEY = "ecom_device_id";
export const DEVICE_ID_COOKIE_NAME = "ecom_device_id";
export const DEVICE_ID_HEADER = "X-Device-Id";

const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;
const COOKIE_MAX_AGE_SECONDS = 31_536_000; // 1 year

let inMemoryDeviceId: string | null = null;

function normalizeDeviceId(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return DEVICE_ID_PATTERN.test(trimmed) ? trimmed : null;
}

function generateDeviceId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  const rand = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
  return `dev_${rand}`.slice(0, 64);
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined" || !document.cookie) return null;
  const prefix = `${name}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (!trimmed.startsWith(prefix)) continue;
    const raw = trimmed.slice(prefix.length);
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return null;
}

function writeCookie(name: string, value: string): void {
  if (typeof document === "undefined") return;
  try {
    const secureFlag =
      typeof window !== "undefined" && window.location?.protocol === "https:"
        ? "; Secure"
        : "";
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
  } catch {
    // Cookie writes can fail in restricted browser contexts
  }
}

function readLocalStorage(key: string): string | null {
  if (typeof localStorage === "undefined") return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorage(key: string, value: string): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Fallback to cookie/memory when storage is disabled
  }
}

/**
 * Returns a persistent per-browser device identifier generated via `crypto.randomUUID()`,
 * stored in `localStorage` and synced to a first-party cookie for OAuth redirect flows.
 */
export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "";

  const fromStorage = normalizeDeviceId(
    readLocalStorage(DEVICE_ID_STORAGE_KEY),
  );
  if (fromStorage) {
    inMemoryDeviceId = fromStorage;
    if (normalizeDeviceId(readCookie(DEVICE_ID_COOKIE_NAME)) !== fromStorage) {
      writeCookie(DEVICE_ID_COOKIE_NAME, fromStorage);
    }
    return fromStorage;
  }

  const fromCookie = normalizeDeviceId(readCookie(DEVICE_ID_COOKIE_NAME));
  if (fromCookie) {
    inMemoryDeviceId = fromCookie;
    writeLocalStorage(DEVICE_ID_STORAGE_KEY, fromCookie);
    return fromCookie;
  }

  if (!inMemoryDeviceId) {
    inMemoryDeviceId = generateDeviceId();
  }
  writeLocalStorage(DEVICE_ID_STORAGE_KEY, inMemoryDeviceId);
  writeCookie(DEVICE_ID_COOKIE_NAME, inMemoryDeviceId);
  return inMemoryDeviceId;
}

export function resetMemoryDeviceId(): void {
  inMemoryDeviceId = null;
}
