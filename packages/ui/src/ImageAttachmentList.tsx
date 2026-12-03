import { useState } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import { Image } from "./Image";
import { ImageViewer } from "./ImageViewer";

const SIZE_CLASSES = {
  sm: "size-12",
  md: "size-16",
  lg: "size-20",
} as const;

export interface ImageAttachmentListProps {
  urls?: string[];
  size?: keyof typeof SIZE_CLASSES;
  alt?: string;
  onRemove?: (index: number) => void;
  className?: string;
  imageClassName?: string;
}

/**
 * Shared thumbnail strip with built-in lightbox preview (`ImageViewer`).
 * Clicking any thumbnail opens the full-screen viewer instead of navigating away.
 */
export function ImageAttachmentList({
  urls,
  size = "lg",
  alt,
  onRemove,
  className,
  imageClassName,
}: ImageAttachmentListProps) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  if (!urls || urls.length === 0) return null;

  const viewerImages = urls.map((src, idx) => ({
    src,
    alt: alt ?? `Ảnh đính kèm ${idx + 1}`,
  }));

  return (
    <>
      <div className={cx("flex flex-wrap gap-2", className)}>
        {urls.map((url, idx) => {
          const itemAlt = alt ?? `Ảnh đính kèm ${idx + 1}`;
          return (
            <div
              key={`${url}-${idx}`}
              className={cx("relative shrink-0", SIZE_CLASSES[size])}
            >
              <button
                type="button"
                onClick={() => setViewerIndex(idx)}
                aria-label={`Xem phóng to ${itemAlt}`}
                className={cx(
                  "size-full rounded-control overflow-hidden border border-line/70 hover:opacity-90 transition-opacity cursor-zoom-in block p-0 bg-transparent",
                  imageClassName,
                )}
              >
                <Image
                  src={url}
                  alt={itemAlt}
                  className="size-full object-cover"
                  fallback={null}
                />
              </button>
              {onRemove && (
                <button
                  type="button"
                  aria-label="Gỡ ảnh đính kèm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(idx);
                  }}
                  className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-ink/80 text-white flex items-center justify-center hover:bg-err shadow-xs cursor-pointer"
                >
                  <Icon name="x" size={11} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <ImageViewer
        images={viewerImages}
        open={viewerIndex !== null}
        index={viewerIndex ?? 0}
        onIndexChange={setViewerIndex}
        onClose={() => setViewerIndex(null)}
      />
    </>
  );
}
