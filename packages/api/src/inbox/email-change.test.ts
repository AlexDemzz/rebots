import { createAuth } from "@rebots/auth";
import type { AuthConfig, CodePurpose } from "@rebots/auth";
import { user } from "@rebots/db/schema/auth";
import { afterEach, describe, expect, it, vi } from "vitest";

import { mapSequentially } from "./sequential";
import { createTestRuntime } from "./test-support";

const OLD = "sam@example.test";
const NEW = "sam@new.test";
/** The one address of the test runtime that has an account already. */
const TAKEN = "owner@example.test";
const WRONG = "000000";

const setUp = async (config: Partial<AuthConfig> = {}) => {
  const { runtime } = await createTestRuntime();
  const { baseUrl, db } = runtime;
  const mails: { email: string; code: string; purpose: CodePurpose }[] = [];
  const bouncing = new Set<string>();
  const auth = createAuth(
    {
      BETTER_AUTH_URL: baseUrl,
      BETTER_AUTH_SECRET: "s".repeat(32),
      ...config,
    },
    db,
    ({ email, code, purpose }) => {
      if (bouncing.has(email)) {
        return Promise.reject(new Error("Bounced"));
      }
      mails.push({ email, code, purpose });
      return Promise.resolve();
    }
  );
  const latest = () => mails.at(-1)?.code;
  let requests = 0;
  const machine = () => {
    const jar = new Map<string, string>();
    const post = async (path: string, body: object) => {
      requests += 1;
      const response = await auth.handler(
        new Request(`${baseUrl}/api/auth${path}`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            // Another one each time, so that only the count of the address applies.
            "cf-connecting-ip": `203.0.113.${requests}`,
            origin: baseUrl,
            cookie: [...jar].map((pair) => pair.join("=")).join("; "),
          },
          body: JSON.stringify(body),
        })
      );
      for (const cookie of response.headers.getSetCookie()) {
        const [pair = ""] = cookie.split(";");
        const [name = "", ...value] = pair.split("=");
        jar.set(name, value.join("="));
      }
      const json: unknown = await response.json();
      return { status: response.status, json };
    };
    return {
      askSignInCode: (email: string) =>
        post("/email-otp/send-verification-otp", { email, type: "sign-in" }),
      signIn: async (email: string) => {
        await post("/email-otp/send-verification-otp", {
          email,
          type: "sign-in",
        });
        return post("/sign-in/email-otp", { email, otp: latest() });
      },
      proveCurrent: (email = OLD) =>
        post("/email-otp/send-verification-otp", {
          email,
          type: "email-verification",
        }),
      askChange: (newEmail = NEW, otp = latest()) =>
        post("/email-otp/request-email-change", { newEmail, otp }),
      change: (newEmail = NEW, otp = latest()) =>
        post("/email-otp/change-email", { newEmail, otp }),
    };
  };
  const emails = async () => {
    const users = await db.select({ email: user.email }).from(user);
    return users.map(({ email }) => email).toSorted();
  };
  const owner = machine();
  await owner.signIn(OLD);
  mails.length = 0;
  return { bouncing, emails, machine, mails, owner };
};

describe("changing the email of an account", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("takes a code from the old address, then one from the new", async () => {
    const { emails, machine, mails, owner } = await setUp();
    await owner.proveCurrent();
    await owner.askChange();

    await expect(emails()).resolves.toStrictEqual([TAKEN, OLD]);
    await expect(owner.change()).resolves.toMatchObject({ status: 200 });
    await expect(emails()).resolves.toStrictEqual([TAKEN, NEW]);
    expect(mails).toMatchObject([
      { email: OLD, purpose: "current-email" },
      { email: NEW, purpose: "new-email" },
    ]);

    // The same account, not a second one.
    await machine().signIn(NEW);

    await expect(emails()).resolves.toStrictEqual([TAKEN, NEW]);
  });

  it("sends nothing to the new address without the old one's code", async () => {
    const { mails, owner } = await setUp();
    await owner.proveCurrent();

    await expect(owner.askChange(NEW, WRONG)).resolves.toMatchObject({
      status: 400,
      json: { code: "INVALID_OTP" },
    });
    expect(mails.map(({ email }) => email)).toStrictEqual([OLD]);
  });

  it("doesn't count a wrong code as an email to the new address", async () => {
    const { mails, owner } = await setUp();
    await mapSequentially([1, 2, 3, 4, 5, 6], async () => {
      await owner.askChange(NEW, WRONG);
    });
    await owner.proveCurrent();

    await expect(owner.askChange()).resolves.toMatchObject({ status: 200 });
    expect(mails.at(-1)?.email).toBe(NEW);
  });

  it("only emails the old address for whoever is signed in to it", async () => {
    const { machine, mails, owner } = await setUp();

    await expect(machine().proveCurrent()).resolves.toMatchObject({
      status: 401,
    });
    await expect(owner.proveCurrent(TAKEN)).resolves.toMatchObject({
      status: 401,
    });
    expect(mails).toHaveLength(0);
  });

  it("doesn't say that an address has an account, nor take it", async () => {
    const { emails, mails, owner } = await setUp();
    await owner.proveCurrent();

    await expect(owner.askChange(TAKEN)).resolves.toMatchObject({
      status: 200,
    });
    expect(mails.map(({ email }) => email)).toStrictEqual([OLD]);
    await expect(owner.change(TAKEN)).resolves.toMatchObject({ status: 400 });
    await expect(emails()).resolves.toStrictEqual([TAKEN, OLD]);
  });

  it("shares the new address's count with its sign-in codes", async () => {
    const { machine, owner } = await setUp();
    await mapSequentially([1, 2, 3, 4, 5], () => machine().askSignInCode(NEW));
    await owner.proveCurrent();

    await expect(owner.askChange()).resolves.toMatchObject({
      status: 429,
      json: { code: "TOO_MANY_CODES" },
    });
  });

  it("says when the new address can't be reached", async () => {
    vi.spyOn(console, "error").mockReturnValue();
    const { bouncing, owner } = await setUp();
    bouncing.add(NEW);
    await owner.proveCurrent();

    await expect(owner.askChange()).resolves.toStrictEqual({
      status: 422,
      json: {
        code: "CODE_NOT_SENT",
        message:
          "The code couldn't be sent to this address. Try another address.",
      },
    });
  });

  it("stays within the addresses the instance allows", async () => {
    const { mails, owner } = await setUp({ ALLOWED_EMAILS: OLD });
    await owner.proveCurrent();

    await expect(owner.askChange()).resolves.toMatchObject({
      status: 403,
      json: { code: "sign_in_restricted" },
    });
    expect(mails.map(({ email }) => email)).toStrictEqual([OLD]);
  });
});
