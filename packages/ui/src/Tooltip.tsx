import {
  useState,
  useRef,
  useId,
  useEffect,
  useCallback,
  cloneElement,
  isValidElement,
  type ReactNode,
  type ReactElement,
  type HTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";

export interface TooltipProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "content"
> {
  content: ReactNode;
  children: ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  delayMs?: number;
  disabled?: boolean;
}

interface TooltipCoords {
  left: number;
  top: number;
  transform: string;
}

const TOOLTIP_OFFSET_PX = 8;

export function Tooltip({
  content,
  children,
  side = "top",
  delayMs = 150,
  disabled = false,
  className = "",
  ...props
}: TooltipProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords>({
    left: 0,
    top: 0,
    transform: "",
  });
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tooltipId = useId();

  const updateCoords = useCallback(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    let left = rect.left + rect.width / 2;
    let top = rect.top - TOOLTIP_OFFSET_PX;
    let transform = "translate(-50%, -100%)";

    switch (side) {
      case "bottom":
        left = rect.left + rect.width / 2;
        top = rect.bottom + TOOLTIP_OFFSET_PX;
        transform = "translate(-50%, 0)";
        break;
      case "left":
        left = rect.left - TOOLTIP_OFFSET_PX;
        top = rect.top + rect.height / 2;
        transform = "translate(-100%, -50%)";
        break;
      case "right":
        left = rect.right + TOOLTIP_OFFSET_PX;
        top = rect.top + rect.height / 2;
        transform = "translate(0, -50%)";
        break;
      case "top":
      default:
        break;
    }

    setCoords({ left, top, transform });
  }, [side]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const hide = () => setIsVisible(false);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [isVisible]);

  if (!content || disabled) {
    return children;
  }

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      updateCoords();
      setIsVisible(true);
    }, delayMs);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsVisible(false);
  };

  const handleFocus = () => {
    updateCoords();
    setIsVisible(true);
  };

  const handleBlur = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsVisible(false);
  };

  const arrowClasses = {
    top: "top-full left-1/2 -translate-x-1/2 border-t-[#101828] border-x-transparent border-b-transparent border-4",
    bottom:
      "bottom-full left-1/2 -translate-x-1/2 border-b-[#101828] border-x-transparent border-t-transparent border-4",
    left: "left-full top-1/2 -translate-y-1/2 border-l-[#101828] border-y-transparent border-r-transparent border-4",
    right:
      "right-full top-1/2 -translate-y-1/2 border-r-[#101828] border-y-transparent border-l-transparent border-4",
  }[side];

  const trigger = isValidElement(children) ? (
    cloneElement(children as ReactElement<Record<string, unknown>>, {
      onMouseEnter: (e: React.MouseEvent) => {
        (
          children.props as { onMouseEnter?: (e: React.MouseEvent) => void }
        )?.onMouseEnter?.(e);
        handleMouseEnter();
      },
      onMouseLeave: (e: React.MouseEvent) => {
        (
          children.props as { onMouseLeave?: (e: React.MouseEvent) => void }
        )?.onMouseLeave?.(e);
        handleMouseLeave();
      },
      onFocus: (e: React.FocusEvent) => {
        (
          children.props as { onFocus?: (e: React.FocusEvent) => void }
        )?.onFocus?.(e);
        handleFocus();
      },
      onBlur: (e: React.FocusEvent) => {
        (
          children.props as { onBlur?: (e: React.FocusEvent) => void }
        )?.onBlur?.(e);
        handleBlur();
      },
      "aria-describedby": isVisible ? tooltipId : undefined,
    })
  ) : (
    <span>{children}</span>
  );

  return (
    <div
      ref={wrapperRef}
      className={cx("relative inline-flex items-center", className)}
      {...props}
    >
      {trigger}

      {isVisible &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            id={tooltipId}
            role="tooltip"
            aria-hidden={!isVisible}
            style={{
              position: "fixed",
              left: `${coords.left}px`,
              top: `${coords.top}px`,
              transform: coords.transform,
            }}
            className="z-[9999] pointer-events-none px-2.5 py-1.5 rounded-[6px] bg-[#101828] text-white text-xs font-medium leading-tight shadow-lg max-w-xs w-max whitespace-normal text-center animate-in fade-in zoom-in-95 duration-150"
          >
            {content}
            <span
              className={cx("absolute size-0 border-solid", arrowClasses)}
              aria-hidden="true"
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
