import { cimd } from "@better-auth/cimd";
import { defineRequestState, hasRequestState } from "@better-auth/core/context";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { mcp } from "@better-auth/mcp";
import type { InboxDatabase } from "@rebots/db";
import * as schema from "@rebots/db/schema/auth";
import { betterAuth } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { generateRandomString } from "better-auth/crypto";
import { decryptOAuthToken } from "better-auth/oauth2";
import { deviceAuthorization, emailOTP, jwt } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";

import { DESKTOP_CLIENT_ID, DESKTOP_SIGN_IN_PATH } from "./desktop";
import { CONSENT_SOURCE_HEADER, SOURCE_CLAIM, mcpResource } from "./mcp-grant";
import { SESSION_NOT_FRESH, SIGN_IN_RESTRICTED } from "./sign-in-error";
import {
  isAppleRelayEmail,
  revokeAppleToken,
  socialOrigins,
  socialProviders,
} from "./social";
import type { SocialConfig } from "./social";

export interface AuthConfig extends SocialConfig {
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  ALLOWED_EMAILS?: string;
  REVIEW_EMAIL?: string;
  REVIEW_CODE?: string;
}

export type SendSignInCode = (input: {
  email: string;
  code: string;
  expiresInMinutes: number;
}) => Promise<void>;

const CODE_LIFETIME_SECONDS = 600;

const MCP_SCOPES = ["openid", "offline_access"];

const RESTRICTED_EMAIL_PATHS = new Set([
  "/email-otp/send-verification-otp",
  "/sign-in/email-otp",
]);

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const parseAllowedEmails = (raw?: string): Set<string> | null => {
  const entries = (raw ?? "").split(",").map(normalizeEmail).filter(Boolean);
  return entries.length > 0 ? new Set(entries) : null;
};

// App directories test with an account that needs no mailbox: this one address
// signs in with a fixed code. Off unless both values are set.
const parseReviewAccount = ({ REVIEW_EMAIL, REVIEW_CODE }: AuthConfig) => {
  const email = normalizeEmail(REVIEW_EMAIL ?? "");
  const code = REVIEW_CODE?.trim() ?? "";
  return email && /^\d{6}$/u.test(code) ? { email, code } : null;
};

const RESTRICTED_MESSAGE = "Sign-in is restricted on this instance.";

const isAllowedEmail = (allowedEmails: Set<string>, email: unknown) =>
  typeof email === "string" && allowedEmails.has(normalizeEmail(email));

// Request-scoped so concurrent consent tabs in the same session never swap sources.
const consentSource = defineRequestState<string | null>(() => null);

// A grant without a source would issue tokens that reach nothing, and its
// stored consent would skip the consent page on every later connect.
const bindConsentSource = async (
  database: InboxDatabase,
  userId: string,
  sourceId: string | undefined
) => {
  const owned = sourceId
    ? await database.query.source.findFirst({
        where: { id: sourceId, userId },
        columns: { id: true },
      })
    : undefined;
  if (!owned) {
    throw new APIError("BAD_REQUEST", {
      message: "Pick a platform for this agent first.",
    });
  }
  await consentSource.set(owned.id);
};

// A connected account opens this one for good, so connecting asks for the same recent sign-in
// that Better Auth asks for to disconnect one or to delete everything.
const assertRecentSignIn = (createdAt: Date, freshAgeSeconds: number) => {
  if (Date.now() - createdAt.getTime() >= freshAgeSeconds * 1000) {
    throw new APIError("FORBIDDEN", {
      code: SESSION_NOT_FRESH,
      message: "Sign in again to connect an account.",
    });
  }
};

// The codes of an address that Apple made up go through Apple, which stops with the link.
const assertKeepsMailbox = async (
  database: InboxDatabase,
  user: { id: string; email: string },
  accountId: unknown
) => {
  if (!isAppleRelayEmail(user.email) || typeof accountId !== "string") {
    return;
  }
  const linked = await database.query.account.findFirst({
    where: { id: accountId, userId: user.id },
    columns: { providerId: true },
  });
  if (linked?.providerId === "apple") {
    throw new APIError("BAD_REQUEST", {
      message: "Apple forwards your sign-in codes, so it stays connected.",
    });
  }
};

const beforeHook = (
  database: InboxDatabase,
  allowedEmails: Set<string> | null
) =>
  createAuthMiddleware(async (ctx) => {
    if (allowedEmails && RESTRICTED_EMAIL_PATHS.has(ctx.path)) {
      if (!isAllowedEmail(allowedEmails, ctx.body?.email)) {
        throw new APIError("FORBIDDEN", { message: RESTRICTED_MESSAGE });
      }
      return;
    }
    const isConsent = ctx.path === "/oauth2/consent" && ctx.body?.accept;
    if (
      !isConsent &&
      ctx.path !== "/link-social" &&
      ctx.path !== "/unlink-account"
    ) {
      return;
    }
    const current = await getSessionFromCtx(ctx);
    if (!current) {
      return;
    }
    if (ctx.path === "/link-social") {
      assertRecentSignIn(
        current.session.createdAt,
        ctx.context.sessionConfig.freshAge
      );
    } else if (ctx.path === "/unlink-account") {
      await assertKeepsMailbox(database, current.user, ctx.body?.accountId);
    } else {
      await bindConsentSource(
        database,
        current.user.id,
        ctx.headers?.get(CONSENT_SOURCE_HEADER)?.trim()
      );
    }
  });

// Better Auth hands the desktop app a bearer token. Its window is a browser like any other:
// it gets the session cookie, and no script ever sees the token.
const afterHook = createAuthMiddleware(async (ctx) => {
  const signedIn = ctx.context.newSession;
  if (ctx.path === "/device/token" && signedIn) {
    await setSessionCookie(ctx, signedIn);
    return ctx.json({ success: true });
  }
});

// Nothing here calls Google or Apple for the person afterwards. Only the refresh token stays,
// encrypted: Apple wants it back to cut the link.
const withoutUnusedTokens = () =>
  Promise.resolve({ data: { accessToken: null, idToken: null } });

export const createAuth = (
  env: AuthConfig,
  database: InboxDatabase,
  sendSignInCode: SendSignInCode
) => {
  const allowedEmails = parseAllowedEmails(env.ALLOWED_EMAILS);
  const review = parseReviewAccount(env);
  const isReview = (email: string) => normalizeEmail(email) === review?.email;
  return betterAuth({
    database: drizzleAdapter(database, {
      provider: "sqlite",
      schema,
    }),
    trustedOrigins: [env.BETTER_AUTH_URL, ...socialOrigins(env)],
    hooks: {
      before: beforeHook(database, allowedEmails),
      after: afterHook,
    },
    emailAndPassword: { enabled: false },
    socialProviders: socialProviders(env),
    account: {
      encryptOAuthTokens: true,
      accountLinking: {
        // From Settings, a signed-in person may connect an account with another address, such as
        // the one Apple makes up to hide theirs.
        allowDifferentEmails: true,
        // An emailed code always opens the account, even with nothing connected.
        allowUnlinkingAll: true,
      },
    },
    databaseHooks: {
      account: {
        create: { before: withoutUnusedTokens },
        update: { before: withoutUnusedTokens },
        delete: {
          // Runs when an account is disconnected, and when the whole user is deleted.
          after: async (removed, ctx) => {
            if (
              removed.providerId !== "apple" ||
              !removed.refreshToken ||
              !ctx
            ) {
              return;
            }
            try {
              await revokeAppleToken(
                env,
                await decryptOAuthToken(removed.refreshToken, ctx.context)
              );
            } catch (error) {
              console.error("Apple still lists Re:bots for this person", error);
            }
          },
        },
      },
    },
    onAPIError: { errorURL: `${env.BETTER_AUTH_URL}/login` },
    user: {
      // Only within a day of signing in: Better Auth refuses an older session.
      deleteUser: { enabled: true },
      validateUserInfo: ({ user }) =>
        allowedEmails && !isAllowedEmail(allowedEmails, user.email)
          ? {
              error: SIGN_IN_RESTRICTED,
              errorDescription: RESTRICTED_MESSAGE,
            }
          : undefined,
    },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/email-otp/send-verification-otp": { window: 60, max: 3 },
        "/sign-in/email-otp": { window: 60, max: 5 },
        "/oauth2/register": { window: 60, max: 10 },
        "/device/code": { window: 60, max: 10 },
      },
    },
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"],
      },
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: CODE_LIFETIME_SECONDS,
        allowedAttempts: 5,
        // Undefined falls back to a random code.
        generateOTP: ({ email, type }) =>
          type === "sign-in" && isReview(email) ? review?.code : undefined,
        sendVerificationOTP: async ({ email, otp, type }) => {
          if (type !== "sign-in" || isReview(email)) {
            return;
          }
          await sendSignInCode({
            email,
            code: otp,
            expiresInMinutes: CODE_LIFETIME_SECONDS / 60,
          });
        },
      }),
      // Google refuses to sign anyone in inside an app's window, so the desktop app asks the
      // browser to do it and waits.
      deviceAuthorization({
        expiresIn: "10m",
        interval: "3s",
        // Letters only: a router reads a code such as 23E45678 in an address as a number.
        generateUserCode: () => generateRandomString(8, "A-Z"),
        verificationUri: `${env.BETTER_AUTH_URL}${DESKTOP_SIGN_IN_PATH}`,
        validateClient: (clientId) => clientId === DESKTOP_CLIENT_ID,
      }),
      // Nothing reads the set-auth-jwt header, and it costs a signature on every session read.
      jwt({ disableSettingJwtHeader: true }),
      mcp({
        resource: mcpResource(env.BETTER_AUTH_URL),
        loginPage: "/login",
        consentPage: "/oauth/consent",
        scopes: MCP_SCOPES,
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        // The consent request names the picked source in a header; bindConsentSource
        // validates ownership and holds it for this request only.
        postLogin: {
          page: "/oauth/consent",
          shouldRedirect: () => false,
          consentReferenceId: async () =>
            (await hasRequestState())
              ? ((await consentSource.get()) ?? undefined)
              : undefined,
        },
        customAccessTokenClaims: ({ referenceId }) =>
          referenceId ? { [SOURCE_CLAIM]: referenceId } : {},
      }),
      cimd({
        // Workers' fetch only reaches public addresses (global_fetch_strictly_public).
        fetchClientMetadataResource: (input, init) => fetch(input, init),
        metadataProfile: "mcp-2026-07-28",
      }),
      tanstackStartCookies(),
    ],
  });
};

export type Auth = ReturnType<typeof createAuth>;
export type Session = Auth["$Infer"]["Session"];
