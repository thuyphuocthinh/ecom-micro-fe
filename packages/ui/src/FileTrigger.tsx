import { useRef, type ChangeEvent, type ReactNode } from "react";

export interface FileTriggerProps {
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  onSelectFiles: (files: File[]) => void;
  children: (trigger: () => void) => ReactNode;
}

/** UI Primitive bọc input file ẩn để feature components không viết thẻ <input> thuần. */
export function FileTrigger({
  accept,
  multiple = false,
  disabled = false,
  ariaLabel,
  onSelectFiles,
  children,
}: FileTriggerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (selected.length > 0) onSelectFiles(selected);
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={handleChange}
        className="sr-only"
        tabIndex={-1}
        aria-label={ariaLabel}
        aria-hidden={ariaLabel ? undefined : true}
      />
      {children(openPicker)}
    </>
  );
}
