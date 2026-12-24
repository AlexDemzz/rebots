import { createAuth } from "@rebots/auth";
import type { AuthConfig } from "@rebots/auth";
import { describe, expect, it } from "vitest";

import { createTestRuntime } from "./test-support";

const REVIEW = { REVIEW_EMAIL: "review@example.test", REVIEW_CODE: "428193" };

const PASSWORD_REVIEW = {
  MCP_REVIEW_EMAIL: "mcp-review@example.test",
  MCP_REVIEW_PASSWORD: "a-long-password-for-tests",
};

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
    askCode: (email: string) =>
      post("/email-otp/send-verification-otp", { email, type: "sign-in" }),
    signInWithPassword: (email: string, password: string) =>
      post("/sign-in/review", { email, password }),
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

describe("review account with a password", () => {
  it("signs in to the same account each time", async () => {
    const { signInWithPassword } = await signInWith(PASSWORD_REVIEW);
    const signIn = () =>
      signInWithPassword(
        "MCP-Review@example.test",
        PASSWORD_REVIEW.MCP_REVIEW_PASSWORD
      );
    const first = await signIn();
    const second = await signIn();

    expect([first.status, second.status]).toStrictEqual([200, 200]);
    expect(first.headers.get("set-cookie")).toContain("session_token");
  });

  it("is told to use its password, and gets no email", async () => {
    const { emailed, askCode } = await signInWith(PASSWORD_REVIEW);
    const response = await askCode(PASSWORD_REVIEW.MCP_REVIEW_EMAIL);

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      code: "USE_PASSWORD",
    });
    expect(emailed).toStrictEqual([]);
  });

  it.each([
    {
      why: "a wrong password",
      config: PASSWORD_REVIEW,
      email: PASSWORD_REVIEW.MCP_REVIEW_EMAIL,
      password: "another-long-password",
    },
    {
      why: "any other account",
      config: PASSWORD_REVIEW,
      email: "owner@example.test",
      password: PASSWORD_REVIEW.MCP_REVIEW_PASSWORD,
    },
    { why: "a server without one", config: {}, email: "", password: "" },
    {
      why: "a password too short to resist guesses",
      config: { ...PASSWORD_REVIEW, MCP_REVIEW_PASSWORD: "short" },
      email: PASSWORD_REVIEW.MCP_REVIEW_EMAIL,
      password: "short",
    },
  ])("refuses $why", async ({ config, email, password }) => {
    const { signInWithPassword } = await signInWith(config);
    const response = await signInWithPassword(email, password);

    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});
