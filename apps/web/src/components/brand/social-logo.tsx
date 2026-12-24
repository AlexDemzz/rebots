import type { SocialProvider } from "@rebots/auth/social-provider";
import { cn } from "@rebots/ui/lib/utils";
import type { ComponentProps } from "react";

export const SOCIAL_NAME: Record<SocialProvider, string> = {
  google: "Google",
  apple: "Apple",
};

// Both are svgl.app's files. Google only allows its own in color.
const LOGO: Record<SocialProvider, string> = {
  google: "bg-[url(/logos/google.svg)] bg-contain bg-center bg-no-repeat",
  apple:
    "bg-current mask-[url(/logos/apple.svg)] mask-contain mask-center mask-no-repeat",
};

export const SocialLogo = ({
  provider,
  className,
  ...props
}: ComponentProps<"span"> & { provider: SocialProvider }) => (
  <span
    aria-hidden
    data-slot="social-logo"
    className={cn("size-4 shrink-0", LOGO[provider], className)}
    {...props}
  />
);
