import { createAuth } from "@rebots/auth";
import { describe, expect, it, vi } from "vitest";

import { createTestRuntime } from "./test-support";

// Better Auth checks no origin in a test environment, and reads which one it is on import.
vi.hoisted(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("TEST", "");
});

const EMAIL = "sam@example.test";
const APP = "rebots://";
const DEV_APP = "rebots-dev://";
const LOCAL = "http://localhost:3100";

const openApp = async (baseUrl = "https://inbox.example.test") => {
  const { runtime } = await createTestRuntime();
  let code = "";
  const auth = createAuth(
    { BETTER_AUTH_URL: baseUrl, BETTER_AUTH_SECRET: "s".repeat(32) },
    runtime.db,
    (sent) => {
      ({ code } = sent);
      return Promise.resolve();
    }
  );
  let cookie = "";
  // As the Better Auth Expo client does: no Origin, its cookie as a plain header.
  const call = (path: string, body?: object, origin = APP) =>
    auth.handler(
      new Request(`${baseUrl}/api/auth${path}`, {
        method: body ? "POST" : "GET",
        headers: {
          "expo-origin": origin,
          ...(body ? { "content-type": "application/json" } : {}),
          ...(cookie ? { cookie } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      })
    );
  return {
    call,
    signIn: async () => {
      await call("/email-otp/send-verification-otp", {
        email: EMAIL,
        type: "sign-in",
      });
      const response = await call("/sign-in/email-otp", {
        email: EMAIL,
        otp: code,
      });
      cookie = response.headers
        .getSetCookie()
        .map((value) => value.split(";")[0])
        .join("; ");
      return response.status;
    },
    session: async () => {
      const response = await call("/get-session");
      return response.json();
    },
  };
};

describe("the mobile app", () => {
  it.each(["/sign-out", "/delete-user"])(
    "signs in with an emailed code, reads its session, then ends it with %s",
    async (path) => {
      const app = await openApp();

      await expect(app.signIn()).resolves.toBe(200);
      await expect(app.session()).resolves.toMatchObject({
        user: { email: EMAIL },
      });

      const response = await app.call(path, {});

      expect(response.status).toBe(200);
      await expect(app.session()).resolves.toBeNull();
    }
  );

  it.each([
    ["the development app on a public server", DEV_APP, undefined, 403],
    ["the development app on a local server", DEV_APP, LOCAL, 200],
    ["another app", "other://", undefined, 403],
    ["Expo Go", "exp://192.168.1.10:8081", undefined, 403],
  ])("answers %s", async (_, origin, baseUrl, status) => {
    const app = await openApp(baseUrl);
    await app.signIn();

    const response = await app.call("/sign-out", {}, origin);

    expect(response.status).toBe(status);
  });

  // A session sent to its scheme could be read by another app that claims it too.
  it.each([
    ["/sign-in/social", { callbackURL: "rebots:///inbox" }],
    ["/sign-in/social", { errorCallbackURL: "rebots://" }],
    ["/sign-in/social", { newUserCallbackURL: "rebots://" }],
    ["/sign-in/social", { callbackURL: "https://elsewhere.test/inbox" }],
    ["/sign-in/social", { callbackURL: "//elsewhere.test/inbox" }],
    ["/link-social", { callbackURL: "rebots:///inbox" }],
  ])("can't have %s come back to %j", async (path, landing) => {
    const app = await openApp();
    await app.signIn();

    const response = await app.call(path, { provider: "google", ...landing });

    expect(response.status).toBe(403);
  });

  it.each(["/inbox", "https://inbox.example.test/inbox"])(
    "may ask to come back to %s",
    async (landing) => {
      const app = await openApp();

      const response = await app.call("/sign-in/social", {
        provider: "google",
        callbackURL: landing,
      });

      // Past the check: no provider is set up here.
      expect(response.status).toBe(404);
    }
  );

  it("can't start the browser sign-in that would end in its scheme", async () => {
    const app = await openApp();

    const response = await app.call(
      "/expo-authorization-proxy?authorizationURL=https%3A%2F%2Faccounts.google.com%2F%3Fstate%3Da"
    );

    expect(response.status).toBe(404);
  });
});
