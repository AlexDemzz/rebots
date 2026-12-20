import { cimd } from "@better-auth/cimd";
import { defineRequestState, hasRequestState } from "@better-auth/core/context";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { mcp } from "@better-auth/mcp";
import type { InboxDatabase } from "@openloops/db";
import * as schema from "@openloops/db/schema/auth";
import { betterAuth } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import { emailOTP, jwt } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";

import { CONSENT_SOURCE_HEADER, SOURCE_CLAIM, mcpResource } from "./mcp-grant";

export interface AuthConfig {
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
}

export type SendSignInCode = (input: {
  email: string;
  code: string;
  expiresInMinutes: number;
}) => Promise<void>;

const CODE_LIFETIME_SECONDS = 600;

const MCP_SCOPES = ["openid", "offline_access"];

// Request-scoped so concurrent consent tabs in the same session never swap sources.
const consentSource = defineRequestState<string | null>(() => null);

// A grant without a source would issue tokens that reach nothing, and its
// stored consent would skip the consent page on every later connect.
const bindConsentSource = (database: InboxDatabase) =>
  createAuthMiddleware(async (ctx) => {
    if (ctx.path !== "/oauth2/consent" || ctx.body?.accept !== true) {
      return;
    }
    const current = await getSessionFromCtx(ctx);
    if (!current) {
      return;
    }
    const sourceId = ctx.headers?.get(CONSENT_SOURCE_HEADER)?.trim();
    const owned = sourceId
      ? await database.query.source.findFirst({
          where: { id: sourceId, userId: current.user.id },
          columns: { id: true },
        })
      : undefined;
    if (!owned) {
      throw new APIError("BAD_REQUEST", {
        message: "Pick a platform for this agent first.",
      });
    }
    await consentSource.set(owned.id);
  });

export const createAuth = (
  env: AuthConfig,
  database: InboxDatabase,
  sendSignInCode: SendSignInCode
) =>
  betterAuth({
    database: drizzleAdapter(database, {
      provider: "sqlite",
      schema,
    }),
    trustedOrigins: [env.BETTER_AUTH_URL],
    hooks: { before: bindConsentSource(database) },
    emailAndPassword: { enabled: false },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: CODE_LIFETIME_SECONDS,
        allowedAttempts: 5,
        sendVerificationOTP: async ({ email, otp, type }) => {
          if (type !== "sign-in") {
            return;
          }
          await sendSignInCode({
            email,
            code: otp,
            expiresInMinutes: CODE_LIFETIME_SECONDS / 60,
          });
        },
      }),
      jwt(),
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

export type Auth = ReturnType<typeof createAuth>;
export type Session = Auth["$Infer"]["Session"];
