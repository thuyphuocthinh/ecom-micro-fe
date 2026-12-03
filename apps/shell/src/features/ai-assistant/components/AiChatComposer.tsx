import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  Button,
  FileTrigger,
  Icon,
  ImageAttachmentList,
  Spinner,
  Textarea,
  Tooltip,
  useImageUpload,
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
  const [isOverflowing, setIsOverflowing] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const {
    isUploading,
    error: uploadError,
    canAddMore: hasUploadSlots,
    uploadFiles,
    removeAt,
    clearError,
  } = useImageUpload({
    urls: attachments,
    onChange: setAttachments,
    onUpload: canAttachImages ? onUploadImage : undefined,
    maxCount: AI_IMAGE_LIMITS.MAX_ATTACHMENTS,
    maxBytes: AI_IMAGE_LIMITS.MAX_BYTES,
    disabled,
    extractErrorMessage: (error) =>
      error instanceof ApiError
        ? error.userMessage
        : error instanceof Error
          ? error.message
          : "Không thể tải ảnh lên lúc này.",
  });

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
    clearError();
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
  const canAddMore = canAttachImages && hasUploadSlots;

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-card border-t border-line px-3 py-2.5 shrink-0 space-y-1.5"
    >
      <ImageAttachmentList
        urls={attachments}
        size="sm"
        alt="Ảnh sắp gửi"
        onRemove={removeAt}
      />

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
              void uploadFiles(files);
            }}
          >
            {(openPicker) => (
              <Tooltip
                content={
                  canAddMore
                    ? `Đính kèm ảnh (tối đa ${AI_IMAGE_LIMITS.MAX_ATTACHMENTS} ảnh)`
                    : `Đã đủ tối đa ${AI_IMAGE_LIMITS.MAX_ATTACHMENTS} ảnh`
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
