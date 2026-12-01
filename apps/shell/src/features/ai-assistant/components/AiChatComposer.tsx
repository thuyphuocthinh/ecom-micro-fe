import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  Button,
  FileTrigger,
  Icon,
  Image,
  Spinner,
  Textarea,
  Tooltip,
} from "@ecom/ui";
import { ApiError } from "@ecom/api";
import {
  AI_COMPOSER_LIMITS,
  AI_IMAGE_LIMITS,
} from "../constants/ai-assistant.constants.ts";

export interface AiChatComposerProps {
  disabled?: boolean;
  isStreaming?: boolean;
  canAttachImages?: boolean;
  onUploadImage?: (file: File) => Promise<string>;
  onSubmit: (value: string, images?: string[]) => void;
  onStop?: () => void;
}

export function AiChatComposer({
  disabled = false,
  isStreaming = false,
  canAttachImages = false,
  onUploadImage,
  onSubmit,
  onStop,
}: AiChatComposerProps) {
  const [value, setValue] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const syncHeight = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    const natural = el.scrollHeight;
    const clamped = Math.min(
      Math.max(natural, AI_COMPOSER_LIMITS.MIN_HEIGHT_PX),
      AI_COMPOSER_LIMITS.MAX_HEIGHT_PX,
    );
    el.style.height = `${clamped}px`;
    setIsOverflowing(natural > AI_COMPOSER_LIMITS.MAX_HEIGHT_PX);
  };

  const handleSelectFiles = async (files: File[]) => {
    if (!onUploadImage || disabled || isUploading) return;
    const remainingSlots = AI_IMAGE_LIMITS.MAX_ATTACHMENTS - attachments.length;
    if (remainingSlots <= 0) return;

    const batch = files.slice(0, remainingSlots);
    setUploadError(null);
    setIsUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of batch) {
        if (file.size > AI_IMAGE_LIMITS.MAX_BYTES) {
          throw new Error("Ảnh vượt quá giới hạn 5MB.");
        }
        uploadedUrls.push(await onUploadImage(file));
      }
      setAttachments((prev) =>
        [...prev, ...uploadedUrls].slice(0, AI_IMAGE_LIMITS.MAX_ATTACHMENTS),
      );
    } catch (error) {
      const msg =
        error instanceof ApiError
          ? error.userMessage
          : error instanceof Error
            ? error.message
            : "Không thể tải ảnh lên lúc này.";
      setUploadError(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const submitValue = () => {
    if (disabled || isUploading || !value.trim()) return;
    const sentImages = attachments.length > 0 ? attachments : undefined;
    if (sentImages) {
      onSubmit(value, sentImages);
    } else {
      onSubmit(value);
    }
    setValue("");
    setAttachments([]);
    setUploadError(null);
    setIsOverflowing(false);
    if (inputRef.current) {
      inputRef.current.style.height = `${AI_COMPOSER_LIMITS.MIN_HEIGHT_PX}px`;
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitValue();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submitValue();
    }
  };

  const showCounter = value.length >= AI_COMPOSER_LIMITS.COUNTER_WARN_THRESHOLD;
  const canAddMore =
    canAttachImages &&
    Boolean(onUploadImage) &&
    attachments.length < AI_IMAGE_LIMITS.MAX_ATTACHMENTS;

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card border-t border-line px-3 py-2.5 shrink-0 space-y-1.5"
    >
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {attachments.map((url) => (
            <div key={url} className="relative">
              <Image
                src={url}
                alt="Ảnh sắp gửi"
                className="size-12 rounded-control object-cover border border-line"
                fallback={null}
              />
              <Button
                type="button"
                variant="secondary"
                size="icon-sm"
                shape="pill"
                aria-label="Gỡ ảnh đính kèm"
                onClick={() =>
                  setAttachments((prev) => prev.filter((item) => item !== url))
                }
                className="absolute -top-1.5 -right-1.5 !size-5 shadow-xs"
              >
                <Icon name="x" size={11} />
              </Button>
            </div>
          ))}
        </div>
      )}

      {uploadError && (
        <p role="alert" className="text-[11px] text-err">
          {uploadError}
        </p>
      )}

      <div className="flex items-end gap-2">
        {canAttachImages && onUploadImage && (
          <FileTrigger
            accept={AI_IMAGE_LIMITS.ACCEPT}
            multiple
            disabled={disabled || isUploading || !canAddMore}
            onSelectFiles={(files) => {
              void handleSelectFiles(files);
            }}
          >
            {(openPicker) => (
              <Tooltip
                content={
                  canAddMore
                    ? "Đính kèm ảnh (tối đa 3 ảnh)"
                    : "Đã đủ tối đa 3 ảnh"
                }
                side="top"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={disabled || isUploading || !canAddMore}
                  onClick={openPicker}
                  aria-label="Đính kèm ảnh"
                  className="shrink-0"
                >
                  {isUploading ? (
                    <Spinner className="size-4 text-brand" />
                  ) : (
                    <Icon name="camera" size={17} />
                  )}
                </Button>
              </Tooltip>
            )}
          </FileTrigger>
        )}

        <Textarea
          ref={inputRef}
          size="sm"
          rows={1}
          value={value}
          maxLength={AI_COMPOSER_LIMITS.MAX_PROMPT_LENGTH}
          disabled={disabled}
          onChange={(e) => {
            setValue(e.target.value);
            syncHeight(e.currentTarget);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Nhập câu hỏi..."
          aria-label="Nội dung tin nhắn gửi trợ lý"
          className={`max-h-[120px] ${isOverflowing ? "overflow-y-auto" : "overflow-y-hidden"}`}
        />
        {isStreaming ? (
          <Tooltip content="Dừng phản hồi" side="top">
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={onStop}
              aria-label="Dừng phản hồi"
              className="shrink-0"
            >
              <Icon name="square" size={14} />
            </Button>
          </Tooltip>
        ) : (
          <Button
            type="submit"
            variant="primary"
            size="icon"
            disabled={disabled || isUploading || !value.trim()}
            aria-label="Gửi tin nhắn"
            className="shrink-0"
          >
            <Icon name="send" size={16} />
          </Button>
        )}
      </div>
      {showCounter && (
        <div
          className={`text-right text-[11px] tabular-nums ${
            value.length >= AI_COMPOSER_LIMITS.MAX_PROMPT_LENGTH
              ? "text-warn font-medium"
              : "text-muted"
          }`}
        >
          {value.length}/{AI_COMPOSER_LIMITS.MAX_PROMPT_LENGTH}
        </div>
      )}
    </form>
  );
}
