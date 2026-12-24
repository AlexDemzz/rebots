import type { SocialProvider } from "@rebots/auth/social-provider";
import { Button } from "@rebots/ui/components/button";
import { FieldError } from "@rebots/ui/components/field";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";

import { SOCIAL_NAME, SocialLogo } from "@/components/brand/social-logo";
import { authClient } from "@/lib/auth-client";
import { socialErrorMessage, socialErrorUrl } from "@/lib/social-sign-in";

export const SocialButtons = ({
  providers,
  error,
  disabled,
  onPick,
}: {
  providers: SocialProvider[];
  error: string | null;
  disabled: boolean;
  onPick: (provider: SocialProvider) => void;
}) => (
  <div className="flex flex-col gap-2">
    {providers.map((provider) => (
      <Button
        key={provider}
        type="button"
        variant="secondary"
        size="lg"
        disabled={disabled}
        onClick={() => onPick(provider)}
      >
        <SocialLogo provider={provider} data-icon="inline-start" />
        Continue with {SOCIAL_NAME[provider]}
      </Button>
    ))}
    <FieldError errors={error ? [{ message: error }] : []} />
  </div>
);

/** Goes to Google or Apple from this page, and on to `callbackURL` once signed in. */
export const SocialSignIn = ({
  providers,
  callbackURL,
}: {
  providers: SocialProvider[];
  callbackURL: string;
}) => {
  const returnedError = useLocation({
    select: ({ searchStr }) => socialErrorMessage(searchStr),
  });
  const [error, setError] = useState(returnedError);
  const [isLeaving, setIsLeaving] = useState(false);

  const signIn = async (provider: SocialProvider) => {
    setError(null);
    setIsLeaving(true);
    const result = await authClient.signIn.social({
      provider,
      callbackURL,
      errorCallbackURL: socialErrorUrl(window.location.href),
    });
    setIsLeaving(false);
    if (result.error) {
      setError(
        result.error.message ?? "Unable to open that sign-in. Try again."
      );
    }
  };

  return (
    <SocialButtons
      providers={providers}
      error={error}
      disabled={isLeaving}
      onPick={signIn}
    />
  );
};
