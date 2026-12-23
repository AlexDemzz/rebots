import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  sessionMiddleware,
} from "better-auth/api";
import { setTokenUtil } from "better-auth/oauth2";
import { z } from "zod";

import { redeemAppleCode } from "./social";
import type { SocialConfig } from "./social";

/** Where the iOS app sends the code of Apple's sheet, once it has signed in with it. */
export const APPLE_GRANT_PATH = "/apple/grant";

/** Keeps what revokes an Apple sign-in made in the iOS app, which Better Auth never sees. */
export const appleGrant = (config: SocialConfig) =>
  ({
    id: "apple-grant",
    endpoints: {
      keepAppleGrant: createAuthEndpoint(
        APPLE_GRANT_PATH,
        {
          method: "POST",
          use: [sessionMiddleware],
          body: z.object({
            bundleId: z.string().min(1).max(200),
            code: z.string().min(1).max(2000),
          }),
        },
        async (ctx) => {
          const { user } = ctx.context.session;
          const grant = await redeemAppleCode(config, ctx.body).catch(
            (error: unknown) => {
              console.error("Apple refused the app's code", error);
              return null;
            }
          );
          const accounts = grant
            ? await ctx.context.internalAdapter.findAccounts(user.id)
            : [];
          // The code may belong to somebody else's sheet: only the account signed in here gets it.
          const mine = accounts.find(
            ({ providerId, accountId }) =>
              providerId === "apple" && accountId === grant?.accountId
          );
          if (!grant || !mine) {
            throw new APIError("BAD_REQUEST", {
              message: "Apple didn't confirm this sign-in",
            });
          }
          await ctx.context.internalAdapter.updateAccount(mine.id, {
            refreshToken: await setTokenUtil(grant.refreshToken, ctx.context),
          });
          return ctx.json({ ok: true });
        }
      ),
    },
  }) satisfies BetterAuthPlugin;
