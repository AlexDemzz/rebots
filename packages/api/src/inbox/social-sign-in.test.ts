import { createAuth } from "@rebots/auth";
import type { AuthConfig } from "@rebots/auth";
import { account, user } from "@rebots/db/schema/auth";
import { eq } from "drizzle-orm";
import {
  SignJWT,
  decodeJwt,
  exportJWK,
  exportPKCS8,
  generateKeyPair,
} from "jose";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createTestRuntime } from "./test-support";

const OWNER = "owner@example.test";
const GOOGLE = {
  GOOGLE_CLIENT_ID: "web.apps.example",
  GOOGLE_CLIENT_SECRET: "google-secret",
};
const APPLE = {
  APPLE_CLIENT_ID: "app.example.web",
  APPLE_TEAM_ID: "TEAM000001",
  APPLE_KEY_ID: "KEY0000001",
  APPLE_APP_BUNDLE_IDS: "app.example.mobile",
};

const privateKeyLine = async () => {
  const { privateKey } = await generateKeyPair("ES256", { extractable: true });
  const pem = await exportPKCS8(privateKey);
  return pem.replaceAll("\n", String.raw`\n`);
};

const setUp = async (config: Partial<AuthConfig>) => {
  const { runtime } = await createTestRuntime();
  const { baseUrl, db } = runtime;
  await db
    .update(user)
    .set({ emailVerified: true })
    .where(eq(user.email, OWNER));
  const auth = createAuth(
    { BETTER_AUTH_URL: baseUrl, BETTER_AUTH_SECRET: "s".repeat(32), ...config },
    db,
    () => Promise.resolve()
  );
  const request = (path: string, init?: RequestInit) =>
    auth.handler(new Request(`${baseUrl}/api/auth${path}`, init));
  const start = (body: object) =>
    request("/sign-in/social", {
      method: "POST",
      headers: { "content-type": "application/json", origin: baseUrl },
      body: JSON.stringify(body),
    });
  return { baseUrl, db, request, start };
};

/** Goes to the provider and comes back, with `profile` as the identity it vouches for. */
const signInThrough = async (
  provider: "google" | "apple",
  config: Partial<AuthConfig>,
  profile: Record<string, unknown>
) => {
  const app = await setUp(config);
  const idToken = await new SignJWT(profile)
    .setProtectedHeader({ alg: "HS256" })
    .sign(new Uint8Array(32));
  const exchanges: URLSearchParams[] = [];
  vi.stubGlobal("fetch", (_url: unknown, init?: RequestInit) => {
    exchanges.push(new URLSearchParams(String(init?.body)));
    return Promise.resolve(
      Response.json({ access_token: "opaque-token", id_token: idToken })
    );
  });
  const started = await app.start({
    provider,
    callbackURL: "/inbox?view=needs",
    errorCallbackURL: `${app.baseUrl}/login`,
  });
  const { url } = (await started.json()) as { url: string };
  const state = new URL(url).searchParams.get("state") ?? "";
  const cookie = started.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const answer = new URLSearchParams({ code: "one-time-code", state });
  const back =
    provider === "apple"
      ? await app.request("/callback/apple", {
          method: "POST",
          headers: {
            "content-type": "application/x-www-form-urlencoded",
            origin: "https://appleid.apple.com",
          },
          body: answer,
        })
      : null;
  const path = back
    ? (back.headers.get("location") ?? "").split("/api/auth")[1]
    : `/callback/google?${answer}`;
  const landed = await app.request(path ?? "", { headers: { cookie } });
  return {
    ...app,
    exchanges,
    location: landed.headers.get("location") ?? "",
    hasSession: landed.headers
      .getSetCookie()
      .some((value) => value.includes("session_token=")),
  };
};

describe("sign in with Google", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("opens the account that already has this email", async () => {
    const { db, location, hasSession } = await signInThrough("google", GOOGLE, {
      sub: "google-1",
      email: OWNER,
      email_verified: true,
      name: "Owner",
      picture: "https://pictures.example/owner.png",
    });

    expect(location).toBe("/inbox?view=needs");
    expect(hasSession).toBeTruthy();

    const accounts = await db.select().from(account);

    expect(accounts).toMatchObject([
      { userId: "usr_1", providerId: "google", accountId: "google-1" },
    ]);
    expect(accounts[0]?.accessToken).not.toBe("opaque-token");
  });

  it("does not open it for an email Google has not verified", async () => {
    const { location, hasSession } = await signInThrough("google", GOOGLE, {
      sub: "google-2",
      email: OWNER,
      email_verified: false,
      name: "Somebody else",
    });

    expect(location).toContain("/login?error=");
    expect(hasSession).toBeFalsy();
  });

  it("creates an account without keeping the picture", async () => {
    const { db } = await signInThrough("google", GOOGLE, {
      sub: "google-3",
      email: "new@example.test",
      email_verified: true,
      name: "New",
      picture: "https://pictures.example/new.png",
    });

    const [created] = await db
      .select()
      .from(user)
      .where(eq(user.email, "new@example.test"));

    expect(created).toMatchObject({ name: "New", image: null });
  });

  it("sends an email outside ALLOWED_EMAILS back to the sign-in page", async () => {
    const { db, location, hasSession } = await signInThrough(
      "google",
      { ...GOOGLE, ALLOWED_EMAILS: OWNER },
      {
        sub: "google-4",
        email: "stranger@example.test",
        email_verified: true,
        name: "Stranger",
      }
    );

    expect(location).toContain("/login?error=sign_in_restricted");
    expect(hasSession).toBeFalsy();
    await expect(db.select().from(user)).resolves.toHaveLength(1);
  });

  it("refuses an existing account that left ALLOWED_EMAILS", async () => {
    const { hasSession } = await signInThrough(
      "google",
      { ...GOOGLE, ALLOWED_EMAILS: "someone@example.test" },
      { sub: "google-5", email: OWNER, email_verified: true, name: "Owner" }
    );

    expect(hasSession).toBeFalsy();
  });
});

describe("sign in with Apple", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("signs in with a secret made from the team's key", async () => {
    const { exchanges, location, hasSession } = await signInThrough(
      "apple",
      { ...APPLE, APPLE_PRIVATE_KEY: await privateKeyLine() },
      { sub: "apple-1", email: OWNER, email_verified: "true" }
    );

    expect(location).toBe("/inbox?view=needs");
    expect(hasSession).toBeTruthy();
    expect(decodeJwt(exchanges[0]?.get("client_secret") ?? "")).toMatchObject({
      iss: "TEAM000001",
      sub: "app.example.web",
      aud: "https://appleid.apple.com",
    });
  });

  it.each([
    { bundle: "app.example.mobile", status: 200 },
    { bundle: "app.somebody.else", status: 401 },
  ])(
    "answers $status to the iOS sheet of $bundle",
    async ({ bundle, status }) => {
      const { start } = await setUp({
        ...APPLE,
        APPLE_PRIVATE_KEY: await privateKeyLine(),
      });
      const { publicKey, privateKey } = await generateKeyPair("RS256");
      const jwk = await exportJWK(publicKey);
      vi.stubGlobal("fetch", () =>
        Promise.resolve(
          Response.json({ keys: [{ ...jwk, kid: "apple-kid", alg: "RS256" }] })
        )
      );
      const token = await new SignJWT({ email: OWNER, email_verified: "true" })
        .setProtectedHeader({ alg: "RS256", kid: "apple-kid" })
        .setIssuer("https://appleid.apple.com")
        .setAudience(bundle)
        .setSubject("apple-2")
        .setIssuedAt()
        .setExpirationTime("10m")
        .sign(privateKey);

      const response = await start({ provider: "apple", idToken: { token } });

      expect(response.status).toBe(status);
    }
  );

  it("leaves the email code working when the key is unreadable", async () => {
    vi.spyOn(console, "error").mockReturnValue();
    const { baseUrl, request } = await setUp({
      ...APPLE,
      APPLE_PRIVATE_KEY: "not a key",
    });

    const response = await request("/email-otp/send-verification-otp", {
      method: "POST",
      headers: { "content-type": "application/json", origin: baseUrl },
      body: JSON.stringify({ email: OWNER, type: "sign-in" }),
    });

    expect(response.status).toBe(200);
  });
});
