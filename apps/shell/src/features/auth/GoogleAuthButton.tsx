import {
  SocialAuthButton,
  type SocialAuthButtonProps,
} from "@/features/auth/SocialAuthButton.tsx";

export type GoogleAuthButtonProps = SocialAuthButtonProps;

export function GoogleAuthButton(props: GoogleAuthButtonProps) {
  return <SocialAuthButton provider="google" {...props} />;
}
