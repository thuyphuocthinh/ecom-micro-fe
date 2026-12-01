import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button, Icon, Textarea, Tooltip } from "@ecom/ui";
import { AI_COMPOSER_LIMITS } from "../constants/ai-assistant.constants.ts";

export interface AiChatComposerProps {
  disabled?: boolean;
  isStreaming?: boolean;
  onSubmit: (value: string) => void;
  onStop?: () => void;
}

export function AiChatComposer({
  disabled = false,
  isStreaming = false,
  onSubmit,
  onStop,
}: AiChatComposerProps) {
  const [value, setValue] = useState("");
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

  const submitValue = () => {
    if (disabled || !value.trim()) return;
    onSubmit(value);
    setValue("");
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
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitValue();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-end gap-2 bg-card border-t border-line px-3 py-2.5 shrink-0"
    >
      <Textarea
        ref={inputRef}
        size="sm"
        rows={1}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          setValue(e.target.value);
          syncHeight(e.currentTarget);
        }}
        onKeyDown={handleKeyDown}
        placeholder="Nhập câu hỏi (Shift+Enter xuống dòng)..."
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
          disabled={disabled || !value.trim()}
          aria-label="Gửi tin nhắn"
          className="shrink-0"
        >
          <Icon name="send" size={16} />
        </Button>
      )}
    </form>
  );
}
