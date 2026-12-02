import { useEffect, useId, type ReactNode } from "react";
import { Button } from "./Button";
import { Card } from "./Card";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";

export type ConfirmDialogVariant = "danger" | "primary";

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: ReactNode;
  variant?: ConfirmDialogVariant;
  icon?: IconName;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  /** Render inside a relative parent container (e.g. a floating chat panel) instead of full viewport. */
  contained?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  variant = "danger",
  icon,
  confirmText = "Xác nhận",
  cancelText = "Hủy",
  loading = false,
  contained = false,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (!loading) onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, loading, onClose]);

  if (!open) return null;

  const isDanger = variant === "danger";
  const resolvedIcon = icon ?? (isDanger ? "trash" : undefined);

  return (
    <div
      className={cx(
        contained ? "absolute inset-0 z-20" : "fixed inset-0 z-60",
        "flex items-center justify-center p-4 bg-ink/50 backdrop-blur-[1px] overscroll-contain",
      )}
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <Card
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={cx(
          "w-full p-5 flex flex-col gap-3.5 bg-card border border-line shadow-xl rounded-2xl",
          contained ? "max-w-[340px]" : "max-w-sm",
        )}
      >
        <div className="flex items-start gap-3">
          {resolvedIcon && (
            <div
              className={cx(
                "size-9 rounded-full flex items-center justify-center shrink-0",
                isDanger ? "bg-err-tint text-err" : "bg-brand-tint text-brand",
              )}
            >
              <Icon name={resolvedIcon} size={17} />
            </div>
          )}
          <div className="min-w-0">
            <h3 id={titleId} className="text-sm font-bold text-ink">
              {title}
            </h3>
            {description && (
              <p
                id={descriptionId}
                className="text-xs text-muted leading-relaxed mt-1"
              >
                {description}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={loading}
            onClick={onClose}
          >
            {cancelText}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={loading}
            disabled={loading}
            onClick={() => void onConfirm()}
            className={
              isDanger ? "bg-err hover:bg-err/90 text-white" : undefined
            }
          >
            {confirmText}
          </Button>
        </div>
      </Card>
    </div>
  );
}
