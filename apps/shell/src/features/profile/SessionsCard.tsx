import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { Button, Card, ConfirmDialog, Spinner, Tag } from "@ecom/ui";
import type { SessionDto } from "@ecom/api";
import { Icon } from "@/components/common/Icon.tsx";
import { useSessionsQuery } from "./hooks/useSessionsQuery.ts";
import {
  useRevokeOtherSessionsMutation,
  useRevokeSessionMutation,
} from "./hooks/useSessionMutations.ts";

type DeviceKind = "desktop" | "mobile" | "tablet";

interface ParsedDevice {
  displayName: string;
  kind: DeviceKind;
  kindLabel: string;
  iconName: "laptop" | "mobile" | "tablet";
}

const DEVICE_KIND_META: Record<
  DeviceKind,
  { kindLabel: string; iconName: "laptop" | "mobile" | "tablet" }
> = {
  desktop: { kindLabel: "Máy tính", iconName: "laptop" },
  mobile: { kindLabel: "Di động", iconName: "mobile" },
  tablet: { kindLabel: "Máy tính bảng", iconName: "tablet" },
};

function parseSessionDevice(rawUserAgent?: string): ParsedDevice {
  const ua = rawUserAgent?.trim() ?? "";
  if (!ua) {
    return {
      displayName: "Thiết bị không xác định",
      kind: "desktop",
      ...DEVICE_KIND_META.desktop,
    };
  }

  let browser = "";
  if (ua.includes("Edg/") || ua.includes("EdgA/") || ua.includes("EdgiOS/")) {
    browser = "Microsoft Edge";
  } else if (ua.includes("OPR/") || ua.includes("Opera")) {
    browser = "Opera";
  } else if (ua.includes("CriOS/") || ua.includes("Chrome/")) {
    browser = "Chrome";
  } else if (ua.includes("FxiOS/") || ua.includes("Firefox/")) {
    browser = "Firefox";
  } else if (ua.includes("Safari/")) {
    browser = "Safari";
  }

  let os = "";
  let kind: DeviceKind = "desktop";
  if (ua.includes("iPhone") || ua.includes("iPod")) {
    os = "iOS";
    kind = "mobile";
  } else if (ua.includes("iPad")) {
    os = "iPadOS";
    kind = "tablet";
  } else if (ua.includes("Android")) {
    os = "Android";
    kind = /\bMobile\b/i.test(ua) ? "mobile" : "tablet";
  } else if (ua.includes("Windows Phone") || ua.includes("IEMobile")) {
    os = "Windows Phone";
    kind = "mobile";
  } else if (ua.includes("Windows")) {
    os = "Windows";
  } else if (ua.includes("Macintosh") || ua.includes("Mac OS")) {
    os = "macOS";
  } else if (ua.includes("CrOS")) {
    os = "ChromeOS";
  } else if (ua.includes("Linux")) {
    os = "Linux";
  } else if (/\bMobile\b/i.test(ua)) {
    kind = "mobile";
  } else if (/\bTablet\b/i.test(ua)) {
    kind = "tablet";
  }

  let displayName: string;
  if (browser && os) displayName = `${browser} trên ${os}`;
  else if (browser) displayName = browser;
  else if (os) displayName = `Trình duyệt trên ${os}`;
  else displayName = ua.length > 48 ? `${ua.slice(0, 48)}…` : ua;

  return {
    displayName,
    kind,
    ...DEVICE_KIND_META[kind],
  };
}

function formatIpAddress(rawIp?: string): string {
  if (!rawIp) return "IP không xác định";
  const cleaned = rawIp.replace(/^::ffff:/, "");
  return cleaned === "::1" ? "127.0.0.1" : cleaned;
}

function formatLastUsed(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

type ConfirmTarget =
  | { type: "one"; session: SessionDto }
  | { type: "others"; count: number }
  | null;

export function SessionsCard() {
  const [searchParams] = useSearchParams();
  const flaggedSessionId = searchParams.get("sessionId")?.trim() || null;
  const flaggedRowRef = useRef<HTMLLIElement | null>(null);

  const {
    data: sessions = [],
    isLoading,
    isError,
    refetch,
  } = useSessionsQuery();
  const revokeOneMutation = useRevokeSessionMutation();
  const revokeOthersMutation = useRevokeOtherSessionsMutation();
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget>(null);

  const flaggedSession = flaggedSessionId
    ? sessions.find((s) => s.id === flaggedSessionId)
    : undefined;
  const flaggedMissing =
    Boolean(flaggedSessionId) && !isLoading && !isError && !flaggedSession;

  useEffect(() => {
    if (!flaggedSession) return;
    flaggedRowRef.current?.scrollIntoView?.({
      behavior: "smooth",
      block: "center",
    });
  }, [flaggedSession]);

  const otherSessionsCount = sessions.filter((s) => !s.current).length;
  const isRevoking =
    revokeOneMutation.isPending || revokeOthersMutation.isPending;

  const handleConfirmRevoke = async () => {
    if (!confirmTarget) return;
    try {
      if (confirmTarget.type === "one") {
        await revokeOneMutation.mutateAsync(confirmTarget.session.id);
      } else {
        await revokeOthersMutation.mutateAsync();
      }
      setConfirmTarget(null);
    } catch {
      // Backend error is intercepted by api.onError and displayed as toast
    }
  };

  return (
    <section id="sessions" aria-labelledby="ss-title">
      <Card className="p-6 sm:p-8 flex flex-col gap-5 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-line">
          <h2
            id="ss-title"
            className="text-[22px] font-bold text-ink flex items-center gap-3"
          >
            <span
              className="size-11 rounded-[12px] bg-[#e3f5ee] text-[#0b7a55] inline-flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Icon name="device" size={24} />
            </span>
            <span>Thiết bị đã đăng nhập</span>
          </h2>

          {otherSessionsCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isRevoking}
              onClick={() =>
                setConfirmTarget({ type: "others", count: otherSessionsCount })
              }
            >
              Đăng xuất thiết bị khác ({otherSessionsCount})
            </Button>
          )}
        </div>

        {flaggedSession && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 rounded-xl bg-warn-tint border border-warn/30 text-sm text-ink"
          >
            <Tag tone="warn" className="shrink-0 mt-0.5">
              Cảnh báo
            </Tag>
            <p className="leading-relaxed">
              Kiểm tra phiên đăng nhập được đánh dấu bên dưới. Nếu không phải
              bạn thực hiện, hãy bấm <strong>Đăng xuất</strong> ngay và{" "}
              <a href="#pw-title" className="underline font-semibold text-ink">
                đổi mật khẩu tài khoản
              </a>
              .
            </p>
          </div>
        )}

        {flaggedMissing && (
          <div
            role="status"
            className="p-4 rounded-xl bg-canvas border border-line text-sm text-muted"
          >
            Phiên được cảnh báo từ email đã được đăng xuất hoặc đã hết hạn.
          </div>
        )}

        {isLoading ? (
          <div
            className="flex items-center gap-2.5 py-4 text-sm text-muted"
            role="status"
          >
            <Spinner size="sm" />
            <span>Đang tải danh sách thiết bị…</span>
          </div>
        ) : isError ? (
          <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-line bg-canvas text-sm">
            <span className="text-muted">
              Không tải được danh sách thiết bị đã đăng nhập.
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
            >
              Thử lại
            </Button>
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-muted py-2">
            Chưa ghi nhận phiên đăng nhập nào.
          </p>
        ) : (
          <ul className="flex flex-col m-0 p-0 list-none">
            {sessions.map((session) => {
              const device = parseSessionDevice(session.deviceName);
              const isFlagged = flaggedSessionId === session.id;
              return (
                <li
                  key={session.id}
                  ref={isFlagged ? flaggedRowRef : undefined}
                  data-flagged={isFlagged ? "true" : undefined}
                  className={
                    isFlagged
                      ? "flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-3.5 -mx-3.5 rounded-xl border border-warn/40 bg-warn-tint/50"
                      : "flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 border-b border-line first:border-t-0 last:border-b-0"
                  }
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      data-testid={`session-icon-${device.iconName}`}
                      className={
                        session.current
                          ? "size-10 rounded-[10px] bg-[#e3f5ee] text-[#0b7a55] inline-flex items-center justify-center shrink-0 mt-0.5"
                          : "size-10 rounded-[10px] bg-canvas border border-line text-ink inline-flex items-center justify-center shrink-0 mt-0.5"
                      }
                      aria-hidden="true"
                    >
                      <Icon name={device.iconName} size={20} />
                    </span>

                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="font-semibold text-ink truncate"
                          title={session.deviceName}
                        >
                          {device.displayName}
                        </span>
                        <Tag tone="default">{device.kindLabel}</Tag>
                        {session.current && <Tag tone="ok">Thiết bị này</Tag>}
                        {isFlagged && (
                          <Tag tone="warn">Phiên được cảnh báo</Tag>
                        )}
                      </div>
                      <p className="text-[13.5px] text-muted tabular-nums">
                        IP {formatIpAddress(session.ipAddress)} •{" "}
                        {session.current
                          ? "Đang hoạt động"
                          : `Hoạt động lần cuối: ${formatLastUsed(session.lastUsedAt)}`}
                      </p>
                    </div>
                  </div>

                  {!session.current && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isRevoking}
                      onClick={() => setConfirmTarget({ type: "one", session })}
                      className="self-start sm:self-center shrink-0"
                    >
                      Đăng xuất
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <ConfirmDialog
        open={confirmTarget !== null}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmRevoke}
        loading={isRevoking}
        variant="danger"
        title={
          confirmTarget?.type === "others"
            ? "Đăng xuất tất cả thiết bị khác?"
            : "Đăng xuất khỏi thiết bị này?"
        }
        description={
          confirmTarget?.type === "others"
            ? `${confirmTarget.count} phiên đăng nhập khác sẽ bị thu hồi ngay lập tức. Thiết bị hiện tại vẫn được giữ nguyên.`
            : confirmTarget
              ? `Phiên trên "${parseSessionDevice(confirmTarget.session.deviceName).displayName}" (IP ${formatIpAddress(confirmTarget.session.ipAddress)}) sẽ bị đăng xuất ngay lập tức.`
              : undefined
        }
        confirmText="Đăng xuất"
      />
    </section>
  );
}
