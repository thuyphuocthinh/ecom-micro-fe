import { useCallback, useState } from "react";

export function resolveTurnstileSiteKey(): string {
  return (
    (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() ??
    ""
  );
}

export interface UseTurnstileResult {
  siteKey: string;
  isEnabled: boolean;
  token: string;
  resetKey: number;
  isReady: boolean;
  onVerify: (token: string) => void;
  onExpireOrError: () => void;
  reset: () => void;
}

/**
 * Manages Cloudflare Turnstile challenge state for public auth forms.
 * Disabled gracefully when VITE_TURNSTILE_SITE_KEY is empty.
 */
export function useTurnstile(): UseTurnstileResult {
  const siteKey = resolveTurnstileSiteKey();
  const isEnabled = siteKey.length > 0;
  const [token, setToken] = useState("");
  const [resetKey, setResetKey] = useState(0);

  const onVerify = useCallback((nextToken: string) => {
    setToken(nextToken);
  }, []);

  const onExpireOrError = useCallback(() => {
    setToken("");
  }, []);

  const reset = useCallback(() => {
    setToken("");
    setResetKey((prev) => prev + 1);
  }, []);

  return {
    siteKey,
    isEnabled,
    token,
    resetKey,
    isReady: !isEnabled || token.length > 0,
    onVerify,
    onExpireOrError,
    reset,
  };
}
