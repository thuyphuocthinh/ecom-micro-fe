const ACCESS_TOKEN_KEY = "ecom.accessToken";
const REFRESH_TOKEN_KEY = "ecom.refreshToken";

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/** The stored value, null when nothing is stored, undefined when storage cannot be used at all. */
function readStorage(key: string): string | null | undefined {
  try {
    return localStorage.getItem(key);
  } catch {
    return undefined; // blocked storage (private window, site data off)
  }
}

function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // The token then lives only in memory: the login is lost when the page reloads
  }
}

/**
 * Where the login lives: both tokens are kept in localStorage, so a reload or a second tab stays
 * logged in and every tab sees the tokens another tab renewed. Memory is the fallback when storage
 * is blocked.
 */
export interface Session {
  getAccessToken(): string | null;
  getRefreshToken(): string | null;
  set(tokens: TokenPair): void;
  clear(): void;
  /**
   * Called after every change of the tokens: `set`, `clear` (in any app sharing this session) and
   * another tab writing or removing them. Made for `useSyncExternalStore`: the listener reads what
   * it cares about (for example "is there a login") and compares. Returns the unsubscribe function.
   */
  subscribe(listener: () => void): () => void;
  /** The shell registers what to do when the login can no longer be renewed (go to the login page). */
  onExpired(listener: () => void): () => void;
  /** Called by the client only. */
  notifyExpired(): void;
}

export function createSession(): Session {
  let accessToken: string | null = null;
  let refreshToken: string | null = null;
  const listeners = new Set<() => void>();
  const changeListeners = new Set<() => void>();

  // A listener that throws must not break set/clear nor keep the others from hearing the change
  const emitChange = () => {
    for (const listener of [...changeListeners]) {
      try {
        listener();
      } catch {
        // the listener's own problem
      }
    }
  };
  // Another tab wrote or removed a token (its own writes do not fire `storage` here)
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === ACCESS_TOKEN_KEY ||
      event.key === REFRESH_TOKEN_KEY
    ) {
      emitChange();
    }
  };
  const canListen = () =>
    typeof window !== "undefined" &&
    typeof window.addEventListener === "function";

  // Storage is the truth while it works (another tab may have renewed or cleared the tokens)
  const read = (key: string, inMemory: string | null) => {
    const stored = readStorage(key);
    return stored === undefined ? inMemory : stored;
  };

  return {
    getAccessToken: () => read(ACCESS_TOKEN_KEY, accessToken),
    getRefreshToken: () => read(REFRESH_TOKEN_KEY, refreshToken),
    set(tokens) {
      accessToken = tokens.accessToken;
      refreshToken = tokens.refreshToken;
      writeStorage(ACCESS_TOKEN_KEY, tokens.accessToken);
      writeStorage(REFRESH_TOKEN_KEY, tokens.refreshToken);
      emitChange();
    },
    clear() {
      accessToken = null;
      refreshToken = null;
      writeStorage(ACCESS_TOKEN_KEY, null);
      writeStorage(REFRESH_TOKEN_KEY, null);
      emitChange();
    },
    subscribe(listener) {
      if (changeListeners.size === 0 && canListen()) {
        window.addEventListener("storage", onStorage);
      }
      changeListeners.add(listener);
      return () => {
        if (!changeListeners.delete(listener)) return;
        if (changeListeners.size === 0 && canListen()) {
          window.removeEventListener("storage", onStorage);
        }
      };
    },
    onExpired(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    notifyExpired() {
      for (const listener of [...listeners]) listener();
    },
  };
}

/** The one session every app shares (this module is a Module Federation singleton). */
export const session: Session = createSession();

export function hasActiveSession(target: Session = session): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean(target.getAccessToken() || target.getRefreshToken())
  );
}
