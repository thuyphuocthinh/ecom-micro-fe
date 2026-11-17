import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "@ecom/ui";
import { useFacebookLoginMutation } from "@/features/auth/hooks/useFacebookLoginMutation.ts";
import { sanitizeReturnTo } from "@/utils/redirect.ts";
import { Icon } from "@/components/common/Icon.tsx";
import {
  getFacebookAppId,
  loadFacebookScript,
  type FacebookAuthResponse,
} from "@/utils/facebook-auth.ts";

export interface FacebookAuthButtonProps {
  returnTo?: string | null;
  context?: "signin" | "signup";
}

export function FacebookAuthButton({
  returnTo,
  context = "signin",
}: FacebookAuthButtonProps) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [isConnecting, setIsConnecting] = useState(false);
  const facebookLoginMutation = useFacebookLoginMutation();
  const navigate = useNavigate();

  const appId = getFacebookAppId();
  const isTestOrMocked = typeof window !== "undefined" && Boolean(window.FB);
  const isConfigured = Boolean(appId || isTestOrMocked);

  useEffect(() => {
    if (!isConfigured) return;

    let isCancelled = false;

    const initFb = async () => {
      try {
        await loadFacebookScript();
        if (!isCancelled) setStatus("ready");
      } catch {
        if (!isCancelled) setStatus("error");
      }
    };

    void initFb();

    return () => {
      isCancelled = true;
    };
  }, [isConfigured]);

  // Nếu môi trường chưa cấu hình App ID thì tự động ẩn, không làm rác UI của khách
  if (!isConfigured) {
    return null;
  }

  const handleClick = () => {
    if (status === "error" || !window.FB) {
      toast.error(
        "Đăng nhập bằng Facebook tạm thời không khả dụng. Vui lòng thử lại sau.",
      );
      return;
    }

    setIsConnecting(true);

    window.FB.login(
      async (response: FacebookAuthResponse) => {
        if (
          response.status === "connected" &&
          response.authResponse?.accessToken
        ) {
          try {
            const result = await facebookLoginMutation.mutateAsync({
              accessToken: response.authResponse.accessToken,
            });

            if (result.isNewUser) {
              toast.success("Chào mừng bạn gia nhập Ecom!");
            } else {
              toast.success("Đăng nhập thành công!");
            }

            const targetPath = sanitizeReturnTo(returnTo);
            navigate(targetPath, { replace: true });
          } catch {
            // Lỗi backend được hiển thị tập trung qua api.onError (ToastHost)
            setIsConnecting(false);
          }
        } else {
          // Người dùng đóng popup hoặc hủy bỏ quyền -> reset trạng thái nhẹ nhàng, không báo lỗi
          setIsConnecting(false);
        }
      },
      { scope: "public_profile,email" },
    );
  };

  const isPending = isConnecting || facebookLoginMutation.isPending;
  const buttonText =
    context === "signup" ? "Đăng ký với Facebook" : "Tiếp tục với Facebook";

  return (
    <Button
      type="button"
      size="md"
      data-testid="facebook-auth-button"
      disabled={status === "loading" || isPending}
      loading={isPending}
      onClick={handleClick}
      className="w-full min-h-11 justify-center gap-3 text-sm font-semibold bg-[#1877F2] text-white border-transparent hover:bg-[#166fe5] active:bg-[#0c63d4] transition-colors"
    >
      <Icon
        name="facebook"
        size={20}
        className="text-white fill-current shrink-0"
      />
      <span>{status === "loading" ? "Đang tải…" : buttonText}</span>
    </Button>
  );
}
