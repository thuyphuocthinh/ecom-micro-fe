import { Button } from "./Button";
import { cx } from "./cx";
import { FileTrigger } from "./FileTrigger";
import { Icon } from "./Icon";
import { ImageAttachmentList } from "./ImageAttachmentList";
import {
  DEFAULT_IMAGE_MAX_BYTES,
  IMAGE_UPLOAD_ACCEPT,
  useImageUpload,
} from "./useImageUpload";

export interface ImageUploaderProps {
  urls: string[];
  onChange: (next: string[]) => void;
  onUpload: (file: File) => Promise<string>;
  multiple?: boolean;
  maxCount?: number;
  maxBytes?: number;
  accept?: string;
  disabled?: boolean;
  buttonLabel?: string;
  thumbnailSize?: "sm" | "md" | "lg";
  className?: string;
  onLimitReached?: (maxCount: number) => void;
  onError?: (message: string) => void;
  extractErrorMessage?: (error: unknown) => string;
}

/**
 * Shared single/multi-image uploader with built-in validation, loading state,
 * removable thumbnails, and lightbox preview (`ImageAttachmentList`).
 */
export function ImageUploader({
  urls,
  onChange,
  onUpload,
  multiple = true,
  maxCount = multiple ? 5 : 1,
  maxBytes = DEFAULT_IMAGE_MAX_BYTES,
  accept = IMAGE_UPLOAD_ACCEPT,
  disabled = false,
  buttonLabel = "Đính kèm ảnh",
  thumbnailSize = "md",
  className,
  onLimitReached,
  onError,
  extractErrorMessage,
}: ImageUploaderProps) {
  const effectiveMax = multiple ? maxCount : 1;
  const { isUploading, error, canAddMore, uploadFiles, removeAt } =
    useImageUpload({
      urls,
      onChange,
      onUpload,
      maxCount: effectiveMax,
      maxBytes,
      disabled,
      onLimitReached,
      onError,
      extractErrorMessage,
    });

  return (
    <div className={cx("space-y-2", className)}>
      <div className="flex items-center gap-2">
        <FileTrigger
          accept={accept}
          multiple={multiple && effectiveMax > 1}
          disabled={disabled || isUploading || !canAddMore}
          onSelectFiles={(files) => void uploadFiles(files)}
        >
          {(openPicker) => (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={isUploading}
              disabled={disabled || !canAddMore}
              onClick={openPicker}
            >
              <Icon name="camera" size={14} />
              <span>
                {effectiveMax > 1
                  ? `${buttonLabel} (${urls.length}/${effectiveMax})`
                  : buttonLabel}
              </span>
            </Button>
          )}
        </FileTrigger>
      </div>

      {error && (
        <p role="alert" className="text-xs text-err">
          {error}
        </p>
      )}

      <ImageAttachmentList
        urls={urls}
        size={thumbnailSize}
        onRemove={disabled ? undefined : removeAt}
      />
    </div>
  );
}
