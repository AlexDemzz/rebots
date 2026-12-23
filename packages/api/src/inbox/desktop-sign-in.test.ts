import { createAuth } from "@rebots/auth";
import { DESKTOP_CLIENT_ID } from "@rebots/auth/desktop";
import { deviceCode, session } from "@rebots/db/schema/auth";
import { describe, expect, it } from "vitest";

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
    return async (path: string, body?: object) => {
      const response = await auth.handler(
        new Request(`${baseUrl}/api/auth${path}`, {
          method: body ? "POST" : "GET",
          headers: {
            "content-type": "application/json",
            origin: baseUrl,
            cookie,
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
  const collect = (device_code: string) =>
    app("/device/token", {
      grant_type: "urn:ietf:params:oauth:grant-type:device_code",
      client_id: DESKTOP_CLIENT_ID,
      device_code,
    });
  return { db, app, browser, signInBrowser, ask, collect };
};

describe("desktop sign-in", () => {
  it("signs the app in once the browser allows it, and shows it no token", async () => {
    const { app, browser, signInBrowser, ask, collect } = await setUp();
    const request = await ask();
    await signInBrowser();
    await browser(`/device?user_code=${request.user_code}`);
    await browser("/device/approve", { userCode: request.user_code });

    const collected = await collect(request.device_code);

    expect(collected).toStrictEqual({ status: 200, json: { success: true } });
    await expect(app("/get-session")).resolves.toMatchObject({
      json: { user: { email: EMAIL } },
    });
  });

  it("gives the session only once", async () => {
    const { db, browser, signInBrowser, ask, collect } = await setUp();
    const request = await ask();
    await signInBrowser();
    await browser(`/device?user_code=${request.user_code}`);
    await browser("/device/approve", { userCode: request.user_code });
    await collect(request.device_code);

    await expect(collect(request.device_code)).resolves.toMatchObject({
      status: 400,
    });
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
