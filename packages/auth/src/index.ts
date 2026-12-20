import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import type { Database } from "@openloops/db";
import * as schema from "@openloops/db/schema/auth";
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";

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
      tanstackStartCookies(),
    ],
  });

export type Session = ReturnType<typeof createAuth>["$Infer"]["Session"];
