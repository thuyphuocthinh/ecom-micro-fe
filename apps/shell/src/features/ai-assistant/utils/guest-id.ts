import {
  AI_GUEST_ID_STORAGE_KEY,
  AI_SSE_HEADERS,
} from "../constants/ai-assistant.constants.ts";

let memoryGuestId: string | null = null;

export function generateGuestId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
}

export function getOrCreateGuestId(): string {
  try {
    if (typeof sessionStorage !== "undefined") {
      const existing = sessionStorage.getItem(AI_GUEST_ID_STORAGE_KEY);
      if (existing) return existing;
      const next = generateGuestId();
      sessionStorage.setItem(AI_GUEST_ID_STORAGE_KEY, next);
      return next;
    }
  } catch {
    // Fallback to in-memory ID when storage is blocked
  }
  if (!memoryGuestId) {
    memoryGuestId = generateGuestId();
  }
  return memoryGuestId;
}

export function buildGuestHeaders(
  isAuthenticated: boolean,
): Record<string, string> | undefined {
  if (isAuthenticated) return undefined;
  return { [AI_SSE_HEADERS.GUEST_ID]: getOrCreateGuestId() };
}

export function resetMemoryGuestId(): void {
  memoryGuestId = null;
}
