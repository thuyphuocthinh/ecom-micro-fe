export type LogLevel = "debug" | "info" | "warn" | "error";

export interface DevLogger {
  debug: (message: string, detail?: unknown) => void;
  info: (message: string, detail?: unknown) => void;
  warn: (message: string, detail?: unknown) => void;
  error: (message: string, detail?: unknown) => void;
}

export function logDev(
  scope: string,
  level: LogLevel,
  message: string,
  detail?: unknown,
): void {
  if (!import.meta.env.DEV) return;
  const tag = `[${scope}] ${message}`;
  if (detail !== undefined) {
    console[level](tag, detail);
  } else {
    console[level](tag);
  }
}

export function createLogger(scope: string): DevLogger {
  return {
    debug: (message, detail) => logDev(scope, "debug", message, detail),
    info: (message, detail) => logDev(scope, "info", message, detail),
    warn: (message, detail) => logDev(scope, "warn", message, detail),
    error: (message, detail) => logDev(scope, "error", message, detail),
  };
}
