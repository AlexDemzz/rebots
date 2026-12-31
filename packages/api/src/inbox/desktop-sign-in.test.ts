import { createAuth } from "@rebots/auth";
import {
  DESKTOP_CLIENT_ID,
  DESKTOP_CONFIRMATION_HEADER,
} from "@rebots/auth/desktop";
import { confirmationCode } from "@rebots/auth/desktop-confirmation";
import { signedUpAt } from "@rebots/auth/new-account";
import { deviceCode, session, user } from "@rebots/db/schema/auth";
import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";

import { purgeSignInRecords } from "./sign-in-records";
import { createTestRuntime } from "./test-support";

const EMAIL = "sam@example.test";
const HOUR = 60 * 60 * 1000;

/** The app's window and the person's browser, each with its own cookies. */
const setUp = async () => {
  const { runtime } = await createTestRuntime();
  const { baseUrl, db } = runtime;
  let code = "";
  const auth = createAuth(
    { BETTER_AUTH_URL: baseUrl, BETTER_AUTH_SECRET: "s".repeat(32) },
    db,
    (sent) => {
      ({ code } = sent);
      return Promise.resolve();
    }
  );
  const client = () => {
    let cookie = "";
    return async (
      path: string,
      body?: object,
      headers?: Record<string, string>
    ) => {
      const response = await auth.handler(
        new Request(`${baseUrl}/api/auth${path}`, {
          method: body ? "POST" : "GET",
          headers: {
            "content-type": "application/json",
            origin: baseUrl,
            cookie,
            ...headers,
          },
          body: body && JSON.stringify(body),
        })
      );
      const added = response.headers
        .getSetCookie()
        .map((value) => value.split(";")[0]);
      cookie = [cookie, ...added].filter(Boolean).join("; ");
      const json: unknown = await response.json();
      return { status: response.status, json };
    };
  };
  const app = client();
  const browser = client();
  const signInBrowser = async () => {
    await browser("/email-otp/send-verification-otp", {
      email: EMAIL,
      type: "sign-in",
    });
    await browser("/sign-in/email-otp", { email: EMAIL, otp: code });
  };
  const ask = async () => {
    const { json } = await app("/device/code", {
      client_id: DESKTOP_CLIENT_ID,
    });
    return json as { device_code: string; user_code: string };
  };
  /** Allows the request in the browser, which then shows the code to type in the app. */
  const allow = async (userCode: string) => {
    await signInBrowser();
    await browser(`/device?user_code=${userCode}`);
    const { json } = await browser("/device/approve", { userCode });
    return (json as { confirmation: string }).confirmation;
  };
  const collect = (device_code: string, confirmation?: string) =>
    app(
      "/device/token",
      {
        grant_type: "urn:ietf:params:oauth:grant-type:device_code",
        client_id: DESKTOP_CLIENT_ID,
        device_code,
      },
      confirmation ? { [DESKTOP_CONFIRMATION_HEADER]: confirmation } : undefined
    );
  return { db, app, browser, signInBrowser, ask, allow, collect };
};

describe("desktop sign-in", () => {
  it("signs the app in with the code the browser shows, and shows it no token", async () => {
    const { app, ask, allow, collect } = await setUp();
    const request = await ask();
    const confirmation = await allow(request.user_code);

    const collected = await collect(request.device_code, confirmation);

    expect(collected).toStrictEqual({ status: 200, json: { success: true } });
    await expect(app("/get-session")).resolves.toMatchObject({
      json: { user: { email: EMAIL } },
    });
  });

  it("counts the sign-up for the browser's session, not again for the app's", async () => {
    const { db, ask, allow, collect } = await setUp();
    const request = await ask();
    const confirmation = await allow(request.user_code);
    // The time it takes to read the code and type it.
    vi.useFakeTimers({ now: Date.now() + 5000, toFake: ["Date"] });
    await collect(request.device_code, confirmation);
    const signIns = await db
      .select()
      .from(session)
      .innerJoin(user, eq(user.id, session.userId))
      .orderBy(session.createdAt);
    vi.useRealTimers();

    expect(signIns.map(signedUpAt)).toStrictEqual([
      signIns[0]?.user.createdAt.getTime(),
      null,
    ]);
  });

  it("doesn't sign in whoever sent the link around, even once it is allowed", async () => {
    const { db, ask, allow, collect } = await setUp();
    const request = await ask();
    await allow(request.user_code);

    await expect(collect(request.device_code)).resolves.toMatchObject({
      status: 400,
      json: { error: "authorization_pending" },
    });
    await expect(
      collect(request.device_code, request.user_code)
    ).resolves.toMatchObject({
      status: 400,
      json: { error: "wrong_confirmation" },
    });
    // The browser's own.
    await expect(db.select().from(session)).resolves.toHaveLength(1);
  });

  it("shows the right code when the link was retyped", async () => {
    const { ask, allow, collect } = await setUp();
    const request = await ask();
    const confirmation = await allow(request.user_code);

    await expect(
      confirmationCode("s".repeat(32), request.user_code.toLowerCase())
    ).resolves.toBe(confirmation);
    await expect(
      collect(request.device_code, confirmation)
    ).resolves.toMatchObject({ status: 200 });
  });

  it("still takes the right code after a wrong one", async () => {
    const { ask, allow, collect } = await setUp();
    const request = await ask();
    const confirmation = await allow(request.user_code);
    await collect(request.device_code, "AAAAAAAA");

    await expect(
      collect(request.device_code, confirmation)
    ).resolves.toMatchObject({ status: 200 });
  });

  it("gives the session only once", async () => {
    const { db, ask, allow, collect } = await setUp();
    const request = await ask();
    const confirmation = await allow(request.user_code);
    await collect(request.device_code, confirmation);

    await expect(
      collect(request.device_code, confirmation)
    ).resolves.toMatchObject({ status: 400 });
    await expect(db.select().from(session)).resolves.toHaveLength(2);
  });

  it("keeps the app out until someone signed in allows it", async () => {
    const { browser, ask, collect } = await setUp();
    const request = await ask();

    const refused = await browser("/device/approve", {
      userCode: request.user_code,
    });

    expect(refused.status).toBe(401);
    await expect(collect(request.device_code)).resolves.toMatchObject({
      status: 400,
      json: { error: "authorization_pending" },
    });
  });

  it("keeps the app out when the browser denies it", async () => {
    const { browser, signInBrowser, ask, collect } = await setUp();
    const request = await ask();
    await signInBrowser();
    await browser(`/device?user_code=${request.user_code}`);
    await browser("/device/deny", { userCode: request.user_code });

    await expect(collect(request.device_code)).resolves.toMatchObject({
      status: 400,
      json: { error: "access_denied" },
    });
  });

  it("only serves the desktop app", async () => {
    const { app } = await setUp();

    await expect(
      app("/device/code", { client_id: "somebody-else" })
    ).resolves.toMatchObject({ status: 400 });
  });

  it("erases requests nobody finished", async () => {
    const { db, ask } = await setUp();
    await ask();

    await purgeSignInRecords(db, new Date(Date.now() + HOUR));

    await expect(db.select().from(deviceCode)).resolves.toStrictEqual([]);
  });
});
