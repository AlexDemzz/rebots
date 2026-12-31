import { cimd } from "@better-auth/cimd";
import { defineRequestState, hasRequestState } from "@better-auth/core/context";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { expo } from "@better-auth/expo";
import { mcp } from "@better-auth/mcp";
import type { InboxDatabase } from "@rebots/db";
import * as schema from "@rebots/db/schema/auth";
import { betterAuth } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
  isAPIError,
} from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { constantTimeEqual, generateRandomString } from "better-auth/crypto";
import { decryptOAuthToken } from "better-auth/oauth2";
import { deviceAuthorization, emailOTP, jwt } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { z } from "zod";

import { appleGrant } from "./apple-grant";
import {
  DESKTOP_CLIENT_ID,
  DESKTOP_CONFIRMATION_HEADER,
  DESKTOP_SIGN_IN_PATH,
} from "./desktop";
import { assertConfirmed, confirmationCode } from "./desktop-confirmation";
import { CONSENT_SOURCE_HEADER, SOURCE_CLAIM, mcpResource } from "./mcp-grant";
import {
  REVIEW_SIGN_IN_PATH,
  isPasswordReviewer,
  passwordReview,
} from "./password-review";
import type { PasswordReviewConfig } from "./password-review";
import {
  KNOWN_BROWSER_COOKIE,
  KNOWN_BROWSER_SECONDS,
  claimCodeSend,
  knownBrowserToken,
  markCodeSendFailed,
  releaseCodeSend,
} from "./sign-in-codes";
import {
  CODE_NOT_SENT,
  SESSION_NOT_FRESH,
  SIGN_IN_RESTRICTED,
  TOO_MANY_CODES,
  USE_PASSWORD,
} from "./sign-in-error";
import {
  enabledSocialProviders,
  isAppleRelayEmail,
  revokeAppleToken,
  socialOrigins,
  socialProviders,
} from "./social";
import type { SocialConfig } from "./social";

export interface AuthConfig extends SocialConfig, PasswordReviewConfig {
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  ALLOWED_EMAILS?: string;
  REVIEW_EMAIL?: string;
  REVIEW_CODE?: string;
}

/** The last two are the steps of a change of address: its owner proves the old one, then the new one. */
export type CodePurpose = "sign-in" | "current-email" | "new-email";

export type SendCode = (input: {
  email: string;
  code: string;
  purpose: CodePurpose;
  expiresInMinutes: number;
}) => Promise<void>;

const CODE_LIFETIME_SECONDS = 600;

const MCP_SCOPES = ["openid", "offline_access"];

const SEND_CODE_PATH = "/email-otp/send-verification-otp";

const REQUEST_EMAIL_CHANGE_PATH = "/email-otp/request-email-change";
const CHANGE_EMAIL_PATH = "/email-otp/change-email";

const TOKEN_PATH = "/oauth2/token";

/** Where the address that `ALLOWED_EMAILS` has to allow is in each request. */
const EMAIL_FIELDS = new Map([
  [SEND_CODE_PATH, "email"],
  ["/sign-in/email-otp", "email"],
  [REVIEW_SIGN_IN_PATH, "email"],
  [REQUEST_EMAIL_CHANGE_PATH, "newEmail"],
  [CHANGE_EMAIL_PATH, "newEmail"],
]);

/** Each request to one of these emails a code. */
const CODE_PATHS = new Set([SEND_CODE_PATH, REQUEST_EMAIL_CHANGE_PATH]);

const ACCOUNT_PATHS = new Set(["/link-social", "/unlink-account"]);

// Lowercased before it is checked, as Better Auth does: some characters, such as the Kelvin
// sign, only become a plain letter then.
const addressSchema = z.string().toLowerCase().pipe(z.email());

const codeRequestSchema = z.object({
  email: addressSchema,
  type: z.enum(["sign-in", "email-verification"]),
});

const emailChangeSchema = z.object({ newEmail: addressSchema });

/** Better Auth's names for the codes that are sent here. */
const CODE_PURPOSES: Partial<Record<string, CodePurpose>> = {
  "sign-in": "sign-in",
  "email-verification": "current-email",
  "change-email": "new-email",
};

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Whose mail an address is: sam+news@ and sam@ land in the same place. */
const mailboxOf = (email: string) =>
  normalizeEmail(email).replace(/\+[^@]*(?=@)/u, "");

const parseAllowedEmails = (raw?: string): Set<string> | null => {
  const entries = (raw ?? "").split(",").map(normalizeEmail).filter(Boolean);
  return entries.length > 0 ? new Set(entries) : null;
};

// App stores test with an account that needs no mailbox: this one address
// signs in with a fixed code. Off unless both values are set.
const parseReviewAccount = ({ REVIEW_EMAIL, REVIEW_CODE }: AuthConfig) => {
  const email = normalizeEmail(REVIEW_EMAIL ?? "");
  const code = REVIEW_CODE?.trim() ?? "";
  return email && /^\d{6}$/u.test(code) ? { email, code } : null;
};

const APP_ORIGIN = "rebots://";
const APP_DEV_ORIGIN = "rebots-dev://";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

// The mobile app has no web origin: it names its scheme instead. Its development build is
// only let in by a server that runs on the developer's own machine.
const trustedOrigins = (baseUrl: string) =>
  LOOPBACK_HOSTS.has(new URL(baseUrl).hostname)
    ? [baseUrl, APP_ORIGIN, APP_DEV_ORIGIN]
    : [baseUrl, APP_ORIGIN];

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

const assertAllowedEmail = (
  allowedEmails: Set<string> | null,
  email: unknown
) => {
  if (allowedEmails && !isAllowedEmail(allowedEmails, email)) {
    throw new APIError("FORBIDDEN", {
      code: SIGN_IN_RESTRICTED,
      message: RESTRICTED_MESSAGE,
    });
  }
};

const assertSignsInWithCode = (env: AuthConfig, email: unknown) => {
  if (isPasswordReviewer(env, email)) {
    throw new APIError("BAD_REQUEST", {
      code: USE_PASSWORD,
      message: "This account signs in with a password.",
    });
  }
};

// Better Auth logs an email that fails and answers that it left. The failure is kept for the
// request, so that the after hook can answer with it.
const codeSendFailed = defineRequestState(() => false);
const claimedSend = defineRequestState<{
  id: string;
  purpose: CodePurpose;
} | null>(() => null);

const PROVIDER_NAMES = { google: "Google", apple: "Apple" };

const notSentMessage = (env: AuthConfig, purpose: CodePurpose) => {
  if (purpose === "current-email") {
    return "The code couldn't be sent to your current address.";
  }
  const providers =
    purpose === "sign-in"
      ? enabledSocialProviders(env)
          .map((provider) => PROVIDER_NAMES[provider])
          .join(" or ")
      : "";
  return `The code couldn't be sent to this address. Try another address${
    providers && `, or continue with ${providers}`
  }.`;
};

// The same whether or not the address has an account, and whatever went wrong. The apps show this
// message as it is.
const codeNotSent = (env: AuthConfig, purpose: CodePurpose) =>
  new APIError("UNPROCESSABLE_ENTITY", {
    code: CODE_NOT_SENT,
    message: notSentMessage(env, purpose),
  });

// The error's own message can hold the address.
const failureName = (error: unknown) => {
  if (!(error instanceof Error)) {
    return "unknown";
  }
  return "code" in error ? String(error.code) : error.name;
};

type RequestContext = Parameters<typeof getSessionFromCtx>[0];

interface CodeRequest {
  email: string;
  purpose: CodePurpose;
}

/** The code a request would send. Null for what Better Auth refuses on its own, or never sends. */
const codeRequestOf = async (
  ctx: RequestContext
): Promise<CodeRequest | null> => {
  if (ctx.path === REQUEST_EMAIL_CHANGE_PATH) {
    const change = emailChangeSchema.safeParse(ctx.body);
    return change.success && (await getSessionFromCtx(ctx))
      ? { email: change.data.newEmail, purpose: "new-email" }
      : null;
  }
  const request = codeRequestSchema.safeParse(ctx.body);
  if (!request.success) {
    return null;
  }
  const { email, type } = request.data;
  if (type === "sign-in") {
    return { email, purpose: "sign-in" };
  }
  // Better Auth would send this one to any account, whoever asks.
  const current = await getSessionFromCtx(ctx);
  if (current?.user.email.toLowerCase() !== email) {
    throw new APIError("UNAUTHORIZED", {
      message: "Sign in to this account to change its email.",
    });
  }
  return { email, purpose: "current-email" };
};

// An address gets a few codes at a time, whatever the number of machines that ask: each code
// is a few more guesses at the account, and one more email to somebody who may not want it.
const assertMayGetCode = async (
  database: InboxDatabase,
  env: AuthConfig,
  ctx: RequestContext
) => {
  const request = await codeRequestOf(ctx);
  if (!request) {
    return;
  }
  const { email, purpose } = request;
  const { name } = ctx.context.createAuthCookie(KNOWN_BROWSER_COOKIE);
  const mailbox = mailboxOf(email);
  const { id, maySend, isUnreachable } = await claimCodeSend(database, {
    email: mailbox,
    isKnownBrowser: constantTimeEqual(
      ctx.getCookie(name) ?? "",
      await knownBrowserToken(env.BETTER_AUTH_SECRET, mailbox)
    ),
  });
  if (isUnreachable) {
    throw codeNotSent(env, purpose);
  }
  if (!maySend) {
    throw new APIError("TOO_MANY_REQUESTS", {
      code: TOO_MANY_CODES,
      message:
        purpose === "new-email"
          ? "Too many codes were sent to this address. Try again in 15 minutes."
          : "Too many codes were sent to this address. Use the one in the latest email, or try again in 15 minutes.",
    });
  }
  await claimedSend.set({ id, purpose });
};

const CALLBACK_FIELDS = new Set([
  "callbackURL",
  "errorCallbackURL",
  "newUserCallbackURL",
]);

// Better Auth lets a trusted origin be a callback, and its Expo plugin puts the session cookie in
// the URL when that is an app's scheme. Any app on a phone can claim `rebots://` and read it there.
const assertWebCallbacks = (baseUrl: string, input: unknown) => {
  const { origin } = new URL(baseUrl);
  for (const [field, value] of Object.entries(input ?? {})) {
    if (!CALLBACK_FIELDS.has(field) || value === undefined) {
      continue;
    }
    const target =
      typeof value === "string" && URL.canParse(value, origin)
        ? new URL(value, origin)
        : null;
    if (target?.origin !== origin) {
      throw new APIError("FORBIDDEN", {
        message: `${field} must stay on this site.`,
      });
    }
  }
};

// ChatGPT doesn't name the resource its token is for. Better Auth then hands out one that /mcp
// refuses, at sign-in and at each refresh. RFC 8707 lets the server pick a default, and there is
// only one resource here.
const withResource = (body: object | undefined, baseUrl: string) => ({
  resource: mcpResource(baseUrl),
  ...body,
});

const beforeHook = (
  database: InboxDatabase,
  env: AuthConfig,
  allowedEmails: Set<string> | null
) => {
  const { BETTER_AUTH_SECRET: secret, BETTER_AUTH_URL: baseUrl } = env;
  return createAuthMiddleware(async (ctx) => {
    assertWebCallbacks(baseUrl, ctx.body);
    assertWebCallbacks(baseUrl, ctx.query);
    if (ctx.path === TOKEN_PATH) {
      return { context: { body: withResource(ctx.body, baseUrl) } };
    }
    const emailField = EMAIL_FIELDS.get(ctx.path);
    if (emailField) {
      const email: unknown = ctx.body?.[emailField];
      assertAllowedEmail(allowedEmails, email);
      if (CODE_PATHS.has(ctx.path)) {
        assertSignsInWithCode(env, email);
        await assertMayGetCode(database, env, ctx);
      }
      return;
    }
    if (ctx.path === "/device/token") {
      await assertConfirmed(database, secret, {
        deviceCode: ctx.body?.device_code,
        confirmation: ctx.headers?.get(DESKTOP_CONFIRMATION_HEADER),
      });
      return;
    }
    const isConsent = ctx.path === "/oauth2/consent" && ctx.body?.accept;
    if (!isConsent && !ACCOUNT_PATHS.has(ctx.path)) {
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
};

const afterHook = (database: InboxDatabase, env: AuthConfig) => {
  const { BETTER_AUTH_SECRET: secret } = env;
  return createAuthMiddleware(async (ctx) => {
    const send = CODE_PATHS.has(ctx.path) ? await claimedSend.get() : null;
    if (send && (await codeSendFailed.get())) {
      await markCodeSendFailed(database, send.id);
      throw codeNotSent(env, send.purpose);
    }
    // Refused before any code was made, such as for a wrong code from the current address.
    if (send && isAPIError(ctx.context.returned)) {
      await releaseCodeSend(database, send.id);
      return;
    }
    if (ctx.path === "/device/approve" && !isAPIError(ctx.context.returned)) {
      return ctx.json({
        success: true,
        confirmation: await confirmationCode(secret, ctx.body.userCode),
      });
    }
    const signedIn = ctx.context.newSession;
    if (!signedIn) {
      return;
    }
    const { name, attributes } = ctx.context.createAuthCookie(
      KNOWN_BROWSER_COOKIE,
      { maxAge: KNOWN_BROWSER_SECONDS }
    );
    const mailbox = mailboxOf(signedIn.user.email);
    ctx.setCookie(name, await knownBrowserToken(secret, mailbox), attributes);
    // Better Auth hands the desktop app a bearer token. Its window is a browser like any other:
    // it gets the session cookie, and no script ever sees the token.
    if (ctx.path === "/device/token") {
      await setSessionCookie(ctx, signedIn);
      return ctx.json({ success: true });
    }
  });
};

// Nothing here calls Google or Apple for the person afterwards. Only the refresh token stays,
// encrypted: Apple wants it back to cut the link.
const withoutUnusedTokens = () =>
  Promise.resolve({ data: { accessToken: null, idToken: null } });

export const createAuth = (
  env: AuthConfig,
  database: InboxDatabase,
  sendCode: SendCode
) => {
  const allowedEmails = parseAllowedEmails(env.ALLOWED_EMAILS);
  const review = parseReviewAccount(env);
  const isReview = (email: string) => normalizeEmail(email) === review?.email;
  return betterAuth({
    database: drizzleAdapter(database, {
      provider: "sqlite",
      schema,
    }),
    trustedOrigins: [
      ...trustedOrigins(env.BETTER_AUTH_URL),
      ...socialOrigins(env),
    ],
    hooks: {
      before: beforeHook(database, env, allowedEmails),
      after: afterHook(database, env),
    },
    // The browser sign-in of the Expo plugin, which the app doesn't use.
    disabledPaths: ["/expo-authorization-proxy"],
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
        [REQUEST_EMAIL_CHANGE_PATH]: { window: 60, max: 5 },
        [CHANGE_EMAIL_PATH]: { window: 60, max: 5 },
        [REVIEW_SIGN_IN_PATH]: { window: 60, max: 5 },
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
        storeOTP: "encrypted",
        changeEmail: { enabled: true, verifyCurrentEmail: true },
        // A stranger who asks for a code doesn't cancel the one its owner is typing.
        resendStrategy: "reuse",
        // Undefined falls back to a random code.
        generateOTP: ({ email, type }) =>
          type === "sign-in" && isReview(email) ? review?.code : undefined,
        sendVerificationOTP: async ({ email, otp, type }) => {
          const purpose = CODE_PURPOSES[type];
          if (!purpose || isReview(email)) {
            return;
          }
          try {
            await sendCode({
              email,
              code: otp,
              purpose,
              expiresInMinutes: CODE_LIFETIME_SECONDS / 60,
            });
          } catch (error) {
            console.error("A code was not sent:", failureName(error));
            await codeSendFailed.set(true);
          }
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
        // Cline leaves out application_type, and "web" would refuse its callback on the owner's computer.
        clientRegistrationDefaultApplicationType: "infer",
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
      // Reads the app's expo-origin header as the Origin that native requests don't have.
      expo(),
      appleGrant(env),
      passwordReview(env),
      tanstackStartCookies(),
    ],
  });
};

export type Auth = ReturnType<typeof createAuth>;
export type Session = Auth["$Infer"]["Session"];
