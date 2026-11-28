import { useEffect } from "react";
import { Toaster, toast, useSonner } from "sonner";
import { api } from "@ecom/api";

// Initialize Singleton Toast interceptor so any new toast immediately dismisses all previous toasts
let isToastConfigured = false;

function configureSingletonToasts() {
  if (isToastConfigured) return;
  isToastConfigured = true;

  const methods = [
    "success",
    "info",
    "warning",
    "error",
    "custom",
    "message",
    "loading",
  ] as const;

  for (const method of methods) {
    const original = toast[method] as (...args: unknown[]) => unknown;
    (toast as unknown as Record<string, unknown>)[method] = (
      ...args: unknown[]
    ) => {
      toast.dismiss();
      return original(...args);
    };
  }

  const originalPromise = toast.promise;
  toast.promise = ((...args: Parameters<typeof originalPromise>) => {
    toast.dismiss();
    return originalPromise(...args);
  }) as typeof toast.promise;
}

configureSingletonToasts();

/**
 * The one place toasts are shown. Every failed API call of every app (shell, catalog, checkout) reaches
 * `api.onError`, because @ecom/api is a single shared copy, so the remotes need no toast of their own.
 * Customers read `userMessage`: friendly Vietnamese, never a code or a technical word.
 * Configured as a singleton toast host: at any time, at most 1 toast is displayed.
 */
export function ToastHost() {
  const { toasts } = useSonner();

  useEffect(() => {
    if (toasts.length <= 1) return;
    for (const oldToast of toasts.slice(1)) {
      toast.dismiss(oldToast.id);
    }
  }, [toasts]);

  useEffect(() => {
    return api.onError((error) => {
      if (
        error.status === 503 &&
        typeof window !== "undefined" &&
        !window.location.pathname.startsWith("/maintenance")
      ) {
        window.location.href = "/maintenance";
        return;
      }
      toast.error(error.userMessage);
    });
  }, []);

  return (
    <Toaster
      position="top-right"
      closeButton
      richColors
      visibleToasts={1}
      duration={8000}
    />
  );
}
