import { useCallback, useState } from "react";

export const IMAGE_UPLOAD_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const IMAGE_UPLOAD_ACCEPT = IMAGE_UPLOAD_MIME_TYPES.join(",");
export const DEFAULT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export interface ValidateImageFileOptions {
  allowedTypes?: readonly string[];
  maxBytes?: number;
  invalidTypeMessage?: string;
  tooLargeMessage?: string;
}

export function validateImageFile(
  file: File,
  options: ValidateImageFileOptions = {},
): string | null {
  const allowedTypes = options.allowedTypes ?? IMAGE_UPLOAD_MIME_TYPES;
  const maxBytes = options.maxBytes ?? DEFAULT_IMAGE_MAX_BYTES;

  if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
    return (
      options.invalidTypeMessage ??
      "Chỉ chấp nhận file ảnh định dạng JPEG, PNG hoặc WebP"
    );
  }

  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return options.tooLargeMessage ?? `Dung lượng ảnh tối đa ${maxMb} MB`;
  }

  return null;
}

export interface UseImageUploadOptions {
  urls: string[];
  onChange: (next: string[]) => void;
  onUpload?: (file: File) => Promise<string>;
  maxCount?: number;
  maxBytes?: number;
  allowedTypes?: readonly string[];
  disabled?: boolean;
  onLimitReached?: (maxCount: number) => void;
  onError?: (message: string) => void;
  extractErrorMessage?: (error: unknown) => string;
}

export function useImageUpload({
  urls,
  onChange,
  onUpload,
  maxCount = 5,
  maxBytes = DEFAULT_IMAGE_MAX_BYTES,
  allowedTypes = IMAGE_UPLOAD_MIME_TYPES,
  disabled = false,
  onLimitReached,
  onError,
  extractErrorMessage,
}: UseImageUploadOptions) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canAddMore = Boolean(onUpload) && urls.length < maxCount;

  const uploadFiles = useCallback(
    async (files: File[]) => {
      if (!onUpload || disabled || isUploading || files.length === 0) return;

      const remaining = maxCount - urls.length;
      if (remaining <= 0) {
        onLimitReached?.(maxCount);
        return;
      }

      const batch = files.slice(0, remaining);
      for (const file of batch) {
        const validationError = validateImageFile(file, {
          allowedTypes,
          maxBytes,
        });
        if (validationError) {
          setError(validationError);
          onError?.(validationError);
          return;
        }
      }

      setError(null);
      setIsUploading(true);
      try {
        const uploadedUrls = await Promise.all(
          batch.map((file) => onUpload(file)),
        );
        const next =
          maxCount === 1
            ? uploadedUrls.slice(-1)
            : [...urls, ...uploadedUrls].slice(0, maxCount);
        onChange(next);
      } catch (err) {
        const msg = extractErrorMessage
          ? extractErrorMessage(err)
          : err instanceof Error
            ? err.message
            : "Không thể tải ảnh lên lúc này.";
        setError(msg);
        onError?.(msg);
      } finally {
        setIsUploading(false);
      }
    },
    [
      allowedTypes,
      disabled,
      extractErrorMessage,
      isUploading,
      maxBytes,
      maxCount,
      onChange,
      onError,
      onLimitReached,
      onUpload,
      urls,
    ],
  );

  const removeAt = useCallback(
    (index: number) => {
      onChange(urls.filter((_, i) => i !== index));
    },
    [onChange, urls],
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    isUploading,
    error,
    canAddMore,
    uploadFiles,
    removeAt,
    clearError,
  };
}
