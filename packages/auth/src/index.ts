import { cimd } from "@better-auth/cimd";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { mcp } from "@better-auth/mcp";
import type { Database } from "@openloops/db";
import * as schema from "@openloops/db/schema/auth";
import { betterAuth } from "better-auth";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";
import { emailOTP, jwt } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";

import { SOURCE_CLAIM, mcpResource } from "./mcp-grant";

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

// A grant without a source would issue tokens that reach nothing, and its
// stored consent would skip the consent page on every later connect.
const requireGrantedSource = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/oauth2/consent" || ctx.body?.accept !== true) {
    return;
  }
  const current = await getSessionFromCtx(ctx);
  if (!current?.session.oauthSourceId) {
    throw new APIError("BAD_REQUEST", {
      message: "Pick a platform for this agent first.",
    });
  }
});

export const createAuth = (
  env: AuthConfig,
  database: Database,
  sendSignInCode: SendSignInCode
) =>
  betterAuth({
    database: drizzleAdapter(database, {
      provider: "sqlite",
      schema,
    }),
    trustedOrigins: [env.BETTER_AUTH_URL],
    hooks: { before: requireGrantedSource },
    emailAndPassword: { enabled: false },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    session: {
      additionalFields: {
        oauthSourceId: { type: "string", required: false, input: false },
      },
    },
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
        // The owner picks the source on the consent page, which stores it on the
        // session; the grant and its tokens carry it from there.
        postLogin: {
          page: "/oauth/consent",
          shouldRedirect: () => false,
          consentReferenceId: ({ session }) =>
            typeof session.oauthSourceId === "string"
              ? session.oauthSourceId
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
