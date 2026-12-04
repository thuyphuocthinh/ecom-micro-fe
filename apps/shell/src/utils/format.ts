/**
 * Formats a duration in seconds into `mm:ss` string format.
 * E.g., 65 -> "01:05", 2 -> "00:02", 0 -> "00:00"
 */
export function formatDurationMmSs(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safeSeconds / 60);
  const s = safeSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Rounds seconds up to the nearest whole minute.
 * E.g., 900 -> 15, 61 -> 2, 60 -> 1, 0 -> 0
 */
export function secondsToMinutesCeil(seconds: number): number {
  if (seconds <= 0) return 0;
  return Math.ceil(seconds / 60);
}

/** Formats an ISO date-time string in Vietnamese locale (`HH:mm dd/MM/yyyy`). */
export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Formats an ISO timestamp for compact lists:
 * `HH:mm` today, `"Hôm qua"` yesterday, otherwise `dd/MM`.
 */
export function formatRelativeDateTime(iso: string, now = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  if (isSameCalendarDay(date, now)) {
    return date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameCalendarDay(date, yesterday)) return "Hôm qua";

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
  });
}

/**
 * Formats an ISO timestamp for notifications:
 * `"Vừa xong"`, `"N phút trước"`, `"N giờ trước"` today, `"Hôm qua"`, or `dd/MM`.
 */
export function formatRelativeNotificationTime(
  iso: string,
  now = new Date(),
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const diffMinutes = Math.floor(
    Math.max(0, now.getTime() - date.getTime()) / 60_000,
  );
  if (diffMinutes < 1) return "Vừa xong";
  if (diffMinutes < 60) return `${diffMinutes} phút trước`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24 && isSameCalendarDay(date, now)) {
    return `${diffHours} giờ trước`;
  }

  return formatRelativeDateTime(iso, now);
}
