import { useEffect, useRef, useState } from "react";
import { cx } from "./cx";
import { Spinner } from "./Spinner";
import { loadTurnstileScript } from "./turnstile-script";

export interface TurnstileWidgetProps {
  /** Cloudflare Turnstile public site key. Widget renders nothing when empty. */
  siteKey: string;
  /** Optional widget action name verified against backend @RequireTurnstile({ action }). */
  action?: string;
  /** Increment to force a widget reset after a failed/single-use submission. */
  resetKey?: number;
  theme?: "light" | "dark" | "auto";
  size?: "normal" | "compact" | "flexible";
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: () => void;
  className?: string;
}

/**
 * Presentation-only wrapper for Cloudflare Turnstile.
 * Handles lazy singleton script loading, StrictMode cleanup, and token reset.
 */
export function TurnstileWidget({
  siteKey,
  action,
  resetKey = 0,
  theme = "auto",
  size = "flexible",
  onVerify,
  onExpire,
  onError,
  className,
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  const onVerifyRef = useRef(onVerify);
  const onExpireRef = useRef(onExpire);
  const onErrorRef = useRef(onError);
  onVerifyRef.current = onVerify;
  onExpireRef.current = onExpire;
  onErrorRef.current = onError;

  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    if (!siteKey) return;
    let cancelled = false;

    setLoading(true);
    setLoadFailed(false);

    void loadTurnstileScript()
      .then((api) => {
        if (cancelled || !containerRef.current) return;
        const id = api.render(containerRef.current, {
          sitekey: siteKey,
          action,
          theme,
          size,
          callback: (token) => onVerifyRef.current(token),
          "expired-callback": () => onExpireRef.current?.(),
          "error-callback": () => onErrorRef.current?.(),
        });
        widgetIdRef.current = id;
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
        setLoadFailed(true);
        onErrorRef.current?.();
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, action, theme, size]);

  useEffect(() => {
    if (resetKey === 0) return;
    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
    }
  }, [resetKey]);

  if (!siteKey) return null;

  return (
    <div className={cx("flex w-full flex-col gap-1.5", className)}>
      {loading && (
        <div className="flex items-center gap-2 rounded-control border border-line bg-surface px-3 py-2.5 text-xs text-ink-2">
          <Spinner className="size-3.5 text-brand" />
          <span>Đang xác minh trình duyệt…</span>
        </div>
      )}
      {loadFailed && (
        <p className="text-xs text-err" role="alert">
          Không tải được xác minh bảo mật. Hãy tải lại trang và thử lại.
        </p>
      )}
      <div ref={containerRef} className="w-full min-h-[65px]" />
    </div>
  );
}
