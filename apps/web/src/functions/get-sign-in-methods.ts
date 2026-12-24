import { enabledSocialProviders, isAppleRelayEmail } from "@rebots/auth/social";
import type { SocialProvider } from "@rebots/auth/social-provider";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { ENV } from "@/env.server";
import { isDesktopRequest } from "@/lib/desktop-request";
import { authMiddleware } from "@/middleware/auth";
import { createAuth } from "@/services";

export interface SignInMethod {
  provider: SocialProvider;
  /** Null when it is not connected yet. */
  accountId: string | null;
  /** Apple forwards the mail of this account, so the link has to stay. */
  isLocked: boolean;
}

/** What opens this account besides an emailed code, what could, and whether connecting it has to happen in the browser. */
export const getSignInMethods = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const isDesktop = isDesktopRequest();
    const email = context.session?.user.email;
    if (!email) {
      return { methods: [], isDesktop };
    }
    const auth = await createAuth();
    const accounts = await auth.api.listUserAccounts({
      headers: getRequest().headers,
    });
    const methods = enabledSocialProviders(ENV).flatMap<SignInMethod>(
      (provider) => {
        const connected = accounts
          .filter((account) => account.providerId === provider)
          .map((account) => ({
            provider,
            accountId: account.id,
            isLocked: provider === "apple" && isAppleRelayEmail(email),
          }));
        return connected.length > 0
          ? connected
          : [{ provider, accountId: null, isLocked: false }];
      }
    );
    return { methods, isDesktop };
  });
