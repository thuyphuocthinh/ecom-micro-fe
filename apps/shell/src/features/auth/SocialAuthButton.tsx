import { useNavigate } from "react-router";
import { Button, type ButtonVariant } from "@ecom/ui";
import { Icon } from "@/components/common/Icon.tsx";
import type { IconName } from "@/assets/icons";
import { useSocialOAuthMutation } from "@/features/auth/hooks/useSocialOAuthMutation.ts";
import type { SocialOAuthProvider } from "@/types";
import { sanitizeReturnTo } from "@/utils/redirect.ts";

export interface SocialAuthButtonProps {
  returnTo?: string | null;
  context?: "signin" | "signup";
}

interface ProviderUiConfig {
  testId: string;
  variant: ButtonVariant;
  icon: IconName;
  iconClassName?: string;
  buttonClassName: string;
  labels: {
    signin: string;
    signup: string;
  };
}

const PROVIDER_UI_CONFIG: Record<SocialOAuthProvider, ProviderUiConfig> = {
  google: {
    testId: "google-auth-button",
    variant: "secondary",
    icon: "google",
    iconClassName: "shrink-0",
    buttonClassName: "w-full min-h-11 justify-center gap-3 text-sm font-medium",
    labels: {
      signin: "Tiếp tục với Google",
      signup: "Đăng ký với Google",
    },
  },
  facebook: {
    testId: "facebook-auth-button",
    variant: "primary",
    icon: "facebook",
    iconClassName: "text-white fill-current shrink-0",
    buttonClassName:
      "w-full min-h-11 justify-center gap-3 text-sm font-semibold bg-[#1877F2] text-white border-transparent hover:bg-[#166fe5] active:bg-[#0c63d4] transition-colors",
    labels: {
      signin: "Tiếp tục với Facebook",
      signup: "Đăng ký với Facebook",
    },
  },
};

export function SocialAuthButton({
  provider,
  returnTo,
  context = "signin",
}: SocialAuthButtonProps & { provider: SocialOAuthProvider }) {
  const navigate = useNavigate();
  const { startOAuth, isPending } = useSocialOAuthMutation(provider);
  const config = PROVIDER_UI_CONFIG[provider];

  const handleClick = async () => {
    const outcome = await startOAuth();
    if (outcome.status === "success") {
      navigate(sanitizeReturnTo(returnTo), { replace: true });
    }
  };

  return (
    <Button
      type="button"
      variant={config.variant}
      size="md"
      data-testid={config.testId}
      disabled={isPending}
      loading={isPending}
      onClick={() => void handleClick()}
      className={config.buttonClassName}
    >
      <Icon name={config.icon} size={20} className={config.iconClassName} />
      <span>{config.labels[context]}</span>
    </Button>
  );
}
