import { enabledSocialProviders, isAppleRelayEmail } from "@rebots/auth/social";
import type { SocialProvider } from "@rebots/auth/social";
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

/** What opens this account besides an emailed code, and what could. */
export const getSignInMethods = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<SignInMethod[]> => {
    const email = context.session?.user.email;
    if (!email) {
      return [];
    }
    const auth = await createAuth();
    const accounts = await auth.api.listUserAccounts({
      headers: getRequest().headers,
    });
    const canConnect = !isDesktopRequest();
    return enabledSocialProviders(ENV).flatMap<SignInMethod>((provider) => {
      const connected = accounts
        .filter((account) => account.providerId === provider)
        .map((account) => ({
          provider,
          accountId: account.id,
          isLocked: provider === "apple" && isAppleRelayEmail(email),
        }));
      return connected.length > 0 || !canConnect
        ? connected
        : [{ provider, accountId: null, isLocked: false }];
    });
  });
