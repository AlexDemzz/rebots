import { SESSION_NOT_FRESH } from "@rebots/auth/sign-in-error";
import { Button } from "@rebots/ui/components/button";
import { FieldError } from "@rebots/ui/components/field";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@rebots/ui/components/item";
import { ItemInsetSeparator } from "@rebots/ui/components/item-inset-separator";
import { useMutation } from "@tanstack/react-query";
import { useLocation, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { SOCIAL_NAME, SocialLogo } from "@/components/brand/social-logo";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import type { SignInMethod } from "@/functions/get-sign-in-methods";
import { authClient } from "@/lib/auth-client";
import { openBrowser } from "@/lib/desktop";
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

export const SignInMethods = ({
  methods,
  isDesktop,
}: {
  methods: SignInMethod[];
  isDesktop: boolean;
}) => {
  const { email } = useAccount();
  const router = useRouter();
  const returnedError = useLocation({
    select: ({ searchStr }) => connectErrorMessage(searchStr),
  });
  const [isStale, setIsStale] = useState(false);
  const [hasOpenedBrowser, setHasOpenedBrowser] = useState(false);

  // The browser can't tell the app what was connected there.
  useEffect(() => {
    if (!hasOpenedBrowser) {
      return;
    }
    const refresh = () => router.invalidate();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [hasOpenedBrowser, router]);

  const settingsUrl = () =>
    new URL(`/settings#${SECTION_ID}`, window.location.origin).href;

  const change = useMutation({
    mutationFn: async ({ provider, accountId }: SignInMethod) => {
      const { error } = accountId
        ? await authClient.unlinkAccount({ accountId })
        : await authClient.linkSocial({
            provider,
            callbackURL: settingsUrl(),
            errorCallbackURL: settingsUrl(),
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

  const connectOrDisconnect = (method: SignInMethod) => {
    if (isDesktop && !method.accountId) {
      openBrowser(settingsUrl());
      setHasOpenedBrowser(true);
      return;
    }
    change.mutate(method);
  };

  return (
    <section id={SECTION_ID} className="flex flex-col gap-4">
      <Heading>
        <HeadingTitle>Sign-in</HeadingTitle>
        <HeadingDescription>
          A code sent to {email} always works. Connect an account to skip it.
          {isDesktop
            ? " Connecting opens your browser: sign in to Re:bots there with this same address."
            : null}
        </HeadingDescription>
      </Heading>
      <ItemGroup variant="card">
        {methods.map((method) => (
          <Item
            key={method.accountId ?? method.provider}
            render={<li />}
            size="sm"
          >
            <ItemMedia>
              <SocialLogo provider={method.provider} className="size-5" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{SOCIAL_NAME[method.provider]}</ItemTitle>
              <ItemDescription>{describe(method)}</ItemDescription>
            </ItemContent>
            {method.isLocked ? null : (
              <ItemActions>
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label={`${method.accountId ? "Disconnect" : "Connect"} ${SOCIAL_NAME[method.provider]}`}
                  disabled={change.isPending}
                  onClick={() => connectOrDisconnect(method)}
                >
                  {method.accountId ? "Disconnect" : "Connect"}
                </Button>
              </ItemActions>
            )}
            <ItemInsetSeparator aria-hidden />
          </Item>
        ))}
      </ItemGroup>
      <FieldError errors={returnedError ? [{ message: returnedError }] : []} />
      <SignInAgainDialog open={isStale} onOpenChange={setIsStale} />
    </section>
  );
};
