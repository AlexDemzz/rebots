import { createAuth } from "@rebots/auth";
import type { AuthConfig } from "@rebots/auth";
import { afterEach, describe, expect, it, vi } from "vitest";

import { mapSequentially } from "./sequential";
import { createTestRuntime } from "./test-support";

const BOUNCING = "sam@example.test";
/** The one address of the test runtime that has an account. */
const WITH_ACCOUNT = "owner@example.test";

const GOOGLE = { GOOGLE_CLIENT_ID: "google", GOOGLE_CLIENT_SECRET: "secret" };

const suppressed = (email: string) =>
  Object.assign(new Error(`${email} is suppressed`), {
    code: "E_RECIPIENT_SUPPRESSED",
  });

const setUp = async (config: Partial<AuthConfig> = {}) => {
  const errorLog = vi.spyOn(console, "error").mockReturnValue();
  const { runtime } = await createTestRuntime();
  const { baseUrl } = runtime;
  const codes: string[] = [];
  const mail = { isRefused: true };
  const auth = createAuth(
    {
      BETTER_AUTH_URL: baseUrl,
      BETTER_AUTH_SECRET: runtime.masterSecret,
      ...config,
    },
    runtime.db,
    ({ email, code }) => {
      codes.push(code);
      return mail.isRefused
        ? Promise.reject(suppressed(email))
        : Promise.resolve();
    }
  );
  let machines = 0;
  // Each from a machine of its own, so that only the count of the address applies.
  const askCode = async (email = BOUNCING) => {
    machines += 1;
    const response = await auth.handler(
      new Request(`${baseUrl}/api/auth/email-otp/send-verification-otp`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "cf-connecting-ip": `203.0.113.${machines}`,
          origin: baseUrl,
        },
        body: JSON.stringify({ email, type: "sign-in" }),
      })
    );
    const json: unknown = await response.json();
    return { status: response.status, json };
  };
  const askCodes = (times: number) =>
    mapSequentially(Array.from({ length: times }), () => askCode());
  return { askCode, askCodes, codes, errorLog, mail };
};

describe("a code whose email can't be sent", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is not said to be on its way", async () => {
    const { askCode } = await setUp(GOOGLE);

    await expect(askCode()).resolves.toStrictEqual({
      status: 422,
      json: {
        code: "CODE_NOT_SENT",
        message:
          "The code couldn't be sent to this address. Try another address, or continue with Google.",
      },
    });
  });

  it("proposes no provider that the server doesn't have", async () => {
    const { askCode } = await setUp();

    await expect(askCode()).resolves.toMatchObject({
      json: {
        message:
          "The code couldn't be sent to this address. Try another address.",
      },
    });
  });

  it("says nothing about whether the address has an account", async () => {
    const { askCode } = await setUp();

    await expect(askCode(WITH_ACCOUNT)).resolves.toStrictEqual(
      await askCode(BOUNCING)
    );
  });

  it("leaves neither the address nor the code in the logs", async () => {
    const { askCode, codes, errorLog } = await setUp();
    await askCode();

    expect(errorLog.mock.calls).toStrictEqual([
      ["A sign-in code was not sent:", "E_RECIPIENT_SUPPRESSED"],
    ]);
    expect(codes).toHaveLength(1);
  });

  it("still counts, and never points to an email that didn't come", async () => {
    const { askCode, askCodes, codes } = await setUp();
    await askCodes(5);

    await expect(askCode()).resolves.toMatchObject({
      status: 422,
      json: { code: "CODE_NOT_SENT" },
    });
    expect(codes).toHaveLength(5);
  });

  it("doesn't hide the email that did come before it", async () => {
    const { askCode, askCodes, mail } = await setUp();
    mail.isRefused = false;
    await askCode();
    mail.isRefused = true;
    await askCodes(4);

    await expect(askCode()).resolves.toMatchObject({
      status: 429,
      json: { code: "TOO_MANY_CODES" },
    });
  });
});
