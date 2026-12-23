import { SESSION_NOT_FRESH } from "@rebots/auth/sign-in-error";
import { Button } from "@rebots/ui/components/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldTitle,
} from "@rebots/ui/components/field";
import { useMutation } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { useState } from "react";

import { SOCIAL_NAME, SocialLogo } from "@/components/brand/social-logo";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import type { SignInMethod } from "@/functions/get-sign-in-methods";
import { authClient } from "@/lib/auth-client";
import { connectErrorMessage } from "@/lib/social-sign-in";
import { toast } from "@/lib/toast";

import { useAccount } from "./account-menu";
import { SignInAgainDialog } from "./sign-in-again";

const SECTION_ID = "sign-in";

const describe = ({ accountId, isLocked }: SignInMethod) => {
  if (isLocked) {
    return "Connected. Apple hides your email and forwards your codes, so it stays connected.";
  }
  return accountId ? "Connected" : "Not connected";
};

export const SignInMethods = ({ methods }: { methods: SignInMethod[] }) => {
  const { email } = useAccount();
  const router = useRouter();
  const returnedError = useLocation({
    select: ({ searchStr }) => connectErrorMessage(searchStr),
  });
  const [isStale, setIsStale] = useState(false);

  const change = useMutation({
    mutationFn: async ({ provider, accountId }: SignInMethod) => {
      const here = new URL(`/settings#${SECTION_ID}`, window.location.origin)
        .href;
      const { error } = accountId
        ? await authClient.unlinkAccount({ accountId })
        : await authClient.linkSocial({
            provider,
            callbackURL: here,
            errorCallbackURL: here,
          });
      return error;
    },
    onSuccess: async (error, { accountId }) => {
      if (error?.code === SESSION_NOT_FRESH) {
        setIsStale(true);
      } else if (error) {
        toast.error(error.message ?? "Nothing changed. Try again.");
      } else if (accountId) {
        await router.invalidate();
      }
    },
    onError: () => {
      toast.error("Nothing changed. Try again.");
    },
  });

  return (
    <section id={SECTION_ID} className="flex flex-col gap-4">
      <Heading>
        <HeadingTitle>Sign-in</HeadingTitle>
        <HeadingDescription>
          A code sent to {email} always works. Connect an account to skip it.
        </HeadingDescription>
      </Heading>
      {methods.map((method) => (
        <Field
          key={method.accountId ?? method.provider}
          orientation="horizontal"
        >
          <SocialLogo provider={method.provider} className="size-5" />
          <FieldContent>
            <FieldTitle>{SOCIAL_NAME[method.provider]}</FieldTitle>
            <FieldDescription>{describe(method)}</FieldDescription>
          </FieldContent>
          {method.isLocked ? null : (
            <Button
              variant="secondary"
              size="sm"
              aria-label={`${method.accountId ? "Disconnect" : "Connect"} ${SOCIAL_NAME[method.provider]}`}
              disabled={change.isPending}
              onClick={() => change.mutate(method)}
            >
              {method.accountId ? "Disconnect" : "Connect"}
            </Button>
          )}
        </Field>
      ))}
      <FieldError errors={returnedError ? [{ message: returnedError }] : []} />
      <SignInAgainDialog open={isStale} onOpenChange={setIsStale} />
    </section>
  );
};
