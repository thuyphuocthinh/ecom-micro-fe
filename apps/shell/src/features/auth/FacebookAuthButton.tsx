import {
  SocialAuthButton,
  type SocialAuthButtonProps,
} from "@/features/auth/SocialAuthButton.tsx";

export type FacebookAuthButtonProps = SocialAuthButtonProps;

export function FacebookAuthButton(props: FacebookAuthButtonProps) {
  return <SocialAuthButton provider="facebook" {...props} />;
}
