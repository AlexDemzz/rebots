import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { constantTimeEqual } from "better-auth/crypto";
import { z } from "zod";

export interface PasswordReviewConfig {
  MCP_REVIEW_EMAIL?: string;
  MCP_REVIEW_PASSWORD?: string;
}

export const REVIEW_SIGN_IN_PATH = "/sign-in/review";

const PASSWORD_MIN = 16;

const passwordReviewer = (config: PasswordReviewConfig) => {
  const email = config.MCP_REVIEW_EMAIL?.trim().toLowerCase() ?? "";
  const password = config.MCP_REVIEW_PASSWORD?.trim() ?? "";
  return email && password.length >= PASSWORD_MIN ? { email, password } : null;
};

export const isPasswordReviewer = (
  config: PasswordReviewConfig,
  email: unknown
) =>
  typeof email === "string" &&
  passwordReviewer(config)?.email === email.trim().toLowerCase();

/**
 * OpenAI only reviews with an email and a password. This one address has one, kept in the server's
 * settings: Better Auth's own passwords would open its reset routes on every account.
 */
export const passwordReview = (config: PasswordReviewConfig) =>
  ({
    id: "password-review",
    endpoints: {
      signInReview: createAuthEndpoint(
        REVIEW_SIGN_IN_PATH,
        {
          method: "POST",
          body: z.object({
            email: z.string().max(320),
            password: z.string().max(200),
          }),
        },
        async (ctx) => {
          const reviewer = passwordReviewer(config);
          if (
            !reviewer ||
            !isPasswordReviewer(config, ctx.body.email) ||
            !constantTimeEqual(ctx.body.password.trim(), reviewer.password)
          ) {
            throw new APIError("UNAUTHORIZED", {
              message: "That password doesn't match.",
            });
          }
          const { internalAdapter } = ctx.context;
          const known = await internalAdapter.findUserByEmail(reviewer.email);
          const user =
            known?.user ??
            (await internalAdapter.createUser(
              { email: reviewer.email, emailVerified: true, name: "" },
              { method: "password-review" }
            ));
          const session = await internalAdapter.createSession(user.id);
          await setSessionCookie(ctx, { session, user });
          return ctx.json({ success: true });
        }
      ),
    },
  }) satisfies BetterAuthPlugin;
