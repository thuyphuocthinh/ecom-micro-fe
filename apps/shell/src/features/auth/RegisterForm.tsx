import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useSearchParams } from "react-router";
import {
  Button,
  TextField,
  PasswordField,
  Checkbox,
  TurnstileWidget,
} from "@ecom/ui";
import { useRegisterMutation } from "@/features/auth/hooks/useRegisterMutation.ts";
import { useTurnstile } from "@/features/auth/hooks/useTurnstile.ts";
import { registerFormSchema, type RegisterFormData } from "./schemas.ts";
import { GoogleAuthButton } from "./GoogleAuthButton.tsx";
import { FacebookAuthButton } from "./FacebookAuthButton.tsx";
import { Divider } from "@/components/common/Divider.tsx";
import type { RegisterStep1SuccessPayload } from "@/types";

export type { RegisterStep1SuccessPayload };

export function RegisterForm({
  onSuccess,
  initialValues,
}: {
  onSuccess: (payload: RegisterStep1SuccessPayload) => void;
  initialValues?: { displayName?: string; email?: string };
}) {
  const registerMutation = useRegisterMutation();
  const turnstile = useTurnstile();
  const [searchParams] = useSearchParams();
  const rawReturnTo = searchParams.get("returnTo");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerFormSchema),
    mode: "onTouched",
    defaultValues: {
      displayName: initialValues?.displayName || "",
      email: initialValues?.email || "",
      password: "",
      termsAccepted: false,
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    try {
      const resData = await registerMutation.mutateAsync({
        displayName: data.displayName,
        email: data.email,
        password: data.password,
        ...(turnstile.isEnabled ? { turnstileToken: turnstile.token } : {}),
      });

      onSuccess({
        displayName: data.displayName,
        email: data.email,
        password: data.password,
        resendAvailableInSeconds: resData.resendAvailableInSeconds ?? 60,
        verificationExpiresInSeconds:
          resData.verificationExpiresInSeconds ?? 900,
      });
    } catch {
      turnstile.reset();
      // Backend errors are handled centrally via api.onError (ToastHost)
      // Form fields only display Zod errors (AC-4)
    }
  };

  const isLoading = isSubmitting || registerMutation.isPending;

  return (
    <div className="w-full flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="font-head text-3xl sm:text-4xl font-bold text-ink">
          Đăng ký
        </h1>
        <p className="text-ink-2 text-[15px]">
          Đã có tài khoản?{" "}
          <Link
            to={
              rawReturnTo
                ? `/login?returnTo=${encodeURIComponent(rawReturnTo)}`
                : "/login"
            }
            className="text-brand font-semibold underline underline-offset-3 hover:text-brand-dark"
          >
            Đăng nhập
          </Link>
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4.5"
      >
        <TextField
          id="displayName"
          label="Họ và tên"
          type="text"
          autoComplete="name"
          placeholder="Nguyễn Văn A"
          error={errors.displayName?.message}
          {...register("displayName")}
        />

        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          spellCheck={false}
          placeholder="ban@vi-du.com"
          error={errors.email?.message}
          {...register("email")}
        />

        <PasswordField
          id="password"
          label="Mật khẩu"
          autoComplete="new-password"
          placeholder="Ít nhất 8 ký tự…"
          hint="8 đến 128 ký tự, tránh mật khẩu quá phổ biến"
          error={errors.password?.message}
          {...register("password")}
        />

        <Checkbox
          label={
            <span>
              Tôi đồng ý với{" "}
              <Link
                to="/terms"
                target="_blank"
                rel="noreferrer"
                className="text-brand underline underline-offset-2 hover:text-brand-dark"
              >
                Điều khoản dịch vụ
              </Link>{" "}
              và{" "}
              <Link
                to="/privacy"
                target="_blank"
                rel="noreferrer"
                className="text-brand underline underline-offset-2 hover:text-brand-dark"
              >
                Chính sách bảo mật
              </Link>
              .
            </span>
          }
          error={errors.termsAccepted?.message}
          {...register("termsAccepted")}
        />

        {turnstile.isEnabled && (
          <TurnstileWidget
            siteKey={turnstile.siteKey}
            action="register"
            resetKey={turnstile.resetKey}
            onVerify={turnstile.onVerify}
            onExpire={turnstile.onExpireOrError}
            onError={turnstile.onExpireOrError}
          />
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={isLoading}
          disabled={!turnstile.isReady}
          className="w-full mt-2"
        >
          {isLoading ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
        </Button>
      </form>

      <Divider>Hoặc</Divider>

      <div className="flex flex-col gap-3">
        <GoogleAuthButton returnTo={rawReturnTo} context="signup" />
        <FacebookAuthButton returnTo={rawReturnTo} context="signup" />
      </div>
    </div>
  );
}
