import { createAuth } from "@rebots/auth";
import type { AuthConfig } from "@rebots/auth";
import { describe, expect, it } from "vitest";

import { createTestRuntime } from "./test-support";

const REVIEW = { REVIEW_EMAIL: "review@example.test", REVIEW_CODE: "428193" };

const signInWith = async (review: Partial<AuthConfig>) => {
  const { runtime } = await createTestRuntime();
  const emailed: string[] = [];
  const auth = createAuth(
    {
      BETTER_AUTH_URL: runtime.baseUrl,
      BETTER_AUTH_SECRET: runtime.masterSecret,
      ...review,
    },
    runtime.db,
    ({ email }) => {
      emailed.push(email);
      return Promise.resolve();
    }
  );
  const post = (path: string, body: Record<string, string>) =>
    auth.handler(
      new Request(`${runtime.baseUrl}/api/auth${path}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: runtime.baseUrl,
          "cf-connecting-ip": "203.0.113.7",
        },
        body: JSON.stringify(body),
      })
    );
  return {
    emailed,
    signIn: async (email: string, otp: string) => {
      const sent = await post("/email-otp/send-verification-otp", {
        email,
        type: "sign-in",
      });

      expect(sent.status).toBe(200);

      const response = await post("/sign-in/email-otp", { email, otp });
      return response.status;
    },
  };
};

describe("review account", () => {
  it("signs in with the fixed code and no email", async () => {
    const { emailed, signIn } = await signInWith(REVIEW);

    await expect(
      signIn("Review@example.test", REVIEW.REVIEW_CODE)
    ).resolves.toBe(200);
    expect(emailed).toStrictEqual([]);
  });

  it("keeps the fixed code from opening any other account", async () => {
    const { emailed, signIn } = await signInWith(REVIEW);

    await expect(
      signIn("owner@example.test", REVIEW.REVIEW_CODE)
    ).resolves.toBe(400);
    expect(emailed).toStrictEqual(["owner@example.test"]);
  });

  it("is off when the code is not six digits", async () => {
    const { emailed, signIn } = await signInWith({
      ...REVIEW,
      REVIEW_CODE: "",
    });

    await expect(signIn(REVIEW.REVIEW_EMAIL, "000000")).resolves.toBe(400);
    expect(emailed).toStrictEqual([REVIEW.REVIEW_EMAIL]);
  });
});
