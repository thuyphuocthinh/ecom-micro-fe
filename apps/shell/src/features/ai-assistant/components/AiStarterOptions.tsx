import { Button, Icon } from "@ecom/ui";
import { AI_STARTER_OPTIONS } from "../constants/ai-assistant.constants.ts";

export interface AiStarterOptionsProps {
  isSignedIn: boolean;
  onSelect: (prompt: string) => void;
}

export function AiStarterOptions({
  isSignedIn,
  onSelect,
}: AiStarterOptionsProps) {
  const options = isSignedIn
    ? AI_STARTER_OPTIONS.CUSTOMER
    : AI_STARTER_OPTIONS.GUEST;

  return (
    <div className="pt-1 space-y-2">
      <p className="text-[11.5px] font-semibold text-muted px-0.5">
        Gợi ý nhanh cho bạn
      </p>
      <div className="grid grid-cols-1 gap-2">
        {options.map((opt) => (
          <Button
            key={opt.label}
            variant="secondary"
            size="sm"
            shape="card"
            align="between"
            wrap
            onClick={() => onSelect(opt.label)}
            className="w-full py-2.5 text-left border-line hover:border-brand hover:bg-brand-tint/40"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-semibold text-ink">
                {opt.label}
              </span>
              <span className="block text-[11.5px] font-normal text-muted truncate">
                {opt.description}
              </span>
            </span>
            <Icon
              name="chevron-right"
              size={16}
              className="text-placeholder shrink-0"
            />
          </Button>
        ))}
      </div>
    </div>
  );
}
