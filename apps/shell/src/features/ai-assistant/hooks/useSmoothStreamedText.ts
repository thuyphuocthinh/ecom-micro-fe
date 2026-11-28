import { useEffect, useRef, useState } from "react";

const STREAM_TICK_MS = 24;

function resolveCharsPerTick(
  remainingChars: number,
  isActive: boolean,
): number {
  if (!isActive) return Math.max(8, Math.ceil(remainingChars / 6));
  if (remainingChars > 360) return 6;
  if (remainingChars > 140) return 4;
  return 2;
}

interface StreamCursorState {
  length: number;
  isSmoothing: boolean;
}

/**
 * Làm mượt nhịp hiển thị văn bản khi SSE đẩy chunk lớn hoặc nhận frame `data-reply`.
 * Tin nhắn lịch sử / lời chào (isActiveStream = false từ đầu) hiển thị đầy đủ ngay.
 */
export function useSmoothStreamedText(
  targetText: string,
  isActiveStream: boolean,
): string {
  const [cursor, setCursor] = useState<StreamCursorState>(() => ({
    length: isActiveStream ? 0 : targetText.length,
    isSmoothing: isActiveStream,
  }));
  const latestRef = useRef({ targetLength: targetText.length, isActiveStream });

  useEffect(() => {
    latestRef.current = {
      targetLength: targetText.length,
      isActiveStream,
    };
  }, [targetText.length, isActiveStream]);

  const shouldTick =
    targetText.length > 0 &&
    (isActiveStream ||
      (cursor.isSmoothing && cursor.length < targetText.length));

  useEffect(() => {
    if (!shouldTick) return;

    const timer = window.setInterval(() => {
      const { targetLength, isActiveStream: active } = latestRef.current;
      setCursor((prev) => {
        const currentLen = prev.isSmoothing
          ? Math.min(prev.length, targetLength)
          : 0;
        const remaining = targetLength - currentLen;
        if (remaining <= 0) {
          return {
            length: targetLength,
            isSmoothing: active,
          };
        }
        const nextLen = Math.min(
          targetLength,
          currentLen + resolveCharsPerTick(remaining, active),
        );
        return {
          length: nextLen,
          isSmoothing: active || nextLen < targetLength,
        };
      });
    }, STREAM_TICK_MS);

    return () => window.clearInterval(timer);
  }, [shouldTick]);

  if (!targetText) return "";
  if (!isActiveStream && !cursor.isSmoothing) return targetText;
  return targetText.slice(0, Math.min(cursor.length, targetText.length));
}
