import { createAuth } from "@rebots/auth";
import type { AuthConfig } from "@rebots/auth";
import { signedUpAt } from "@rebots/auth/new-account";
import type { InboxDatabase } from "@rebots/db";
import { account, session, user } from "@rebots/db/schema/auth";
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
  profile: Record<string, unknown>,
  before?: (db: InboxDatabase) => Promise<unknown>
) => {
  const app = await setUp(config);
  await before?.(app.db);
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
    expect(accounts[0]).toMatchObject({ accessToken: null, idToken: null });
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

  it.each([
    { email: "new@example.test", account: "new", isSignUp: true },
    { email: OWNER, account: "a minute old", isSignUp: false },
  ])(
    "tells whether it made the account: $account",
    async ({ email, isSignUp }) => {
      const { db } = await signInThrough(
        "google",
        GOOGLE,
        { sub: "google-6", email, email_verified: true, name: "Somebody" },
        (database) =>
          database
            .update(user)
            .set({ createdAt: new Date(Date.now() - 60_000) })
            .where(eq(user.email, OWNER))
      );
      const [signIn] = await db
        .select()
        .from(session)
        .innerJoin(user, eq(user.id, session.userId));

      expect(signIn && signedUpAt(signIn) !== null).toBe(isSignUp);
    }
  );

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

  it("finds the account again when Apple makes up a new address", async () => {
    const { db, location } = await signInThrough(
      "apple",
      { ...APPLE, APPLE_PRIVATE_KEY: await privateKeyLine() },
      {
        sub: "apple-1",
        email: "new@privaterelay.appleid.com",
        email_verified: "true",
      },
      (database) =>
        database.insert(account).values({
          id: "acc_apple",
          accountId: "apple-1",
          providerId: "apple",
          userId: "usr_1",
          updatedAt: new Date(),
        })
    );

    expect(location).toBe("/inbox?view=needs");
    await expect(db.select().from(user)).resolves.toHaveLength(1);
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

const DAY_MS = 24 * 60 * 60 * 1000;

/** Someone signed in with an emailed code, and what they can ask for from Settings. */
const signedIn = async (config: Partial<AuthConfig>, email = OWNER) => {
  const { runtime } = await createTestRuntime();
  const { baseUrl, db } = runtime;
  await db.update(user).set({ email }).where(eq(user.id, "usr_1"));
  let code = "";
  const auth = createAuth(
    { BETTER_AUTH_URL: baseUrl, BETTER_AUTH_SECRET: "s".repeat(32), ...config },
    db,
    (sent) => {
      ({ code } = sent);
      return Promise.resolve();
    }
  );
  let cookie = "";
  const post = async (path: string, body: object) => {
    const response = await auth.handler(
      new Request(`${baseUrl}/api/auth${path}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: baseUrl,
          cookie,
        },
        body: JSON.stringify(body),
      })
    );
    const added = response.headers
      .getSetCookie()
      .map((value) => value.split(";")[0]);
    cookie = [cookie, ...added].filter(Boolean).join("; ");
    return response;
  };
  await post("/email-otp/send-verification-otp", { email, type: "sign-in" });
  await post("/sign-in/email-otp", { email, otp: code });
  return {
    db,
    post,
    connect: async (profile: Record<string, unknown>) => {
      const idToken = await new SignJWT(profile)
        .setProtectedHeader({ alg: "HS256" })
        .sign(new Uint8Array(32));
      vi.stubGlobal("fetch", () =>
        Promise.resolve(
          Response.json({ access_token: "opaque-token", id_token: idToken })
        )
      );
      const started = await post("/link-social", {
        provider: "google",
        callbackURL: "/settings",
        errorCallbackURL: "/settings",
      });
      const { url } = (await started.json()) as { url: string };
      const state = new URL(url).searchParams.get("state") ?? "";
      const landed = await auth.handler(
        new Request(
          `${baseUrl}/api/auth/callback/google?${new URLSearchParams({ code: "one-time-code", state })}`,
          { headers: { cookie } }
        )
      );
      return landed.headers.get("location");
    },
    connected: (providerId: string, refreshToken: string | null = null) =>
      db.insert(account).values({
        id: `acc_${providerId}`,
        accountId: `${providerId}-1`,
        providerId,
        userId: "usr_1",
        refreshToken,
        updatedAt: new Date(),
      }),
  };
};

const revocations = () => {
  const sent: { url: string; body: URLSearchParams }[] = [];
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    sent.push({ url, body: new URLSearchParams(String(init?.body)) });
    return Promise.resolve(new Response(null, { status: 200 }));
  });
  return sent;
};

describe("connected accounts", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("connects a Google account that has another address", async () => {
    const { db, connect } = await signedIn(GOOGLE);

    await expect(
      connect({
        sub: "google-1",
        email: "work@example.test",
        email_verified: true,
      })
    ).resolves.toBe("/settings");
    await expect(db.select().from(account)).resolves.toMatchObject([
      { userId: "usr_1", accountId: "google-1" },
    ]);
    await expect(db.select().from(user)).resolves.toMatchObject([
      { email: OWNER },
    ]);
  });

  it("does not take an account that opens someone else's inbox", async () => {
    const { db, connect } = await signedIn(GOOGLE);
    await db
      .insert(user)
      .values({ id: "usr_2", name: "Sam", email: "sam@example.test" });
    await db.insert(account).values({
      id: "acc_sam",
      accountId: "google-1",
      providerId: "google",
      userId: "usr_2",
      updatedAt: new Date(),
    });

    await expect(
      connect({
        sub: "google-1",
        email: "sam@example.test",
        email_verified: true,
      })
    ).resolves.toContain("error=account_already_linked_to_different_user");
  });

  it("asks for a recent sign-in before it connects anything", async () => {
    const { db, post } = await signedIn(GOOGLE);
    await db.update(session).set({ createdAt: new Date(Date.now() - DAY_MS) });

    const response = await post("/link-social", { provider: "google" });

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      code: "SESSION_NOT_FRESH",
    });
  });

  it("disconnects the only account, since a code still opens the inbox", async () => {
    const { db, post, connected } = await signedIn(GOOGLE);
    await connected("google");

    const response = await post("/unlink-account", { accountId: "acc_google" });

    expect(response.status).toBe(200);
    await expect(db.select().from(account)).resolves.toStrictEqual([]);
  });

  it("keeps Apple connected while it forwards the codes", async () => {
    const { db, post, connected } = await signedIn(
      GOOGLE,
      "x7k2@privaterelay.appleid.com"
    );
    await connected("apple");
    await connected("google");

    const apple = await post("/unlink-account", { accountId: "acc_apple" });
    const google = await post("/unlink-account", { accountId: "acc_google" });

    expect([apple.status, google.status]).toStrictEqual([400, 200]);
    await expect(db.select().from(account)).resolves.toHaveLength(1);
  });

  it.each([
    { path: "/unlink-account", body: { accountId: "acc_apple" } },
    { path: "/delete-user", body: {} },
  ])("tells Apple when $path cuts the link", async ({ path, body }) => {
    const { post, connected } = await signedIn({
      ...APPLE,
      APPLE_PRIVATE_KEY: await privateKeyLine(),
    });
    await connected("apple", "apple-refresh");
    const sent = revocations();

    const response = await post(path, body);

    expect(response.status).toBe(200);
    expect(sent.map(({ url }) => url)).toStrictEqual([
      "https://appleid.apple.com/auth/revoke",
    ]);
    expect(sent[0]?.body.get("token")).toBe("apple-refresh");
  });

  it("still deletes the account when Apple does not answer", async () => {
    vi.spyOn(console, "error").mockReturnValue();
    const { db, post, connected } = await signedIn({
      ...APPLE,
      APPLE_PRIVATE_KEY: await privateKeyLine(),
    });
    await connected("apple", "apple-refresh");
    vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));

    const response = await post("/delete-user", {});

    expect(response.status).toBe(200);
    await expect(db.select().from(user)).resolves.toStrictEqual([]);
  });
});

const BUNDLE = "app.example.mobile";

/** Signed in with a connected Apple account, and Apple answering with a grant for `sub`. */
const withSheet = async (sub: string) => {
  const app = await signedIn({
    ...APPLE,
    APPLE_PRIVATE_KEY: await privateKeyLine(),
  });
  await app.connected("apple");
  const idToken = await new SignJWT({ sub })
    .setProtectedHeader({ alg: "HS256" })
    .sign(new Uint8Array(32));
  const sent: { url: string; body: URLSearchParams }[] = [];
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    sent.push({ url, body: new URLSearchParams(String(init?.body)) });
    return Promise.resolve(
      Response.json({ refresh_token: "app-refresh", id_token: idToken })
    );
  });
  return { ...app, sent };
};

describe("the iOS app's Apple sign-in", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("is revoked as the app when the account is deleted", async () => {
    const { post, sent } = await withSheet("apple-1");

    const kept = await post("/apple/grant", { bundleId: BUNDLE, code: "once" });
    const deleted = await post("/delete-user", {});

    expect([kept.status, deleted.status]).toStrictEqual([200, 200]);
    expect(
      sent.map(({ url, body }) => ({ url, ...Object.fromEntries(body) }))
    ).toMatchObject([
      {
        url: "https://appleid.apple.com/auth/token",
        client_id: BUNDLE,
        code: "once",
      },
      {
        url: "https://appleid.apple.com/auth/revoke",
        client_id: BUNDLE,
        token: "app-refresh",
      },
    ]);
    expect(decodeJwt(sent[1]?.body.get("client_secret") ?? "").sub).toBe(
      BUNDLE
    );
  });

  it("does not keep the grant of somebody else's Apple account", async () => {
    const { db, post } = await withSheet("apple-of-someone-else");

    const response = await post("/apple/grant", {
      bundleId: BUNDLE,
      code: "once",
    });

    expect(response.status).toBe(400);
    await expect(db.select().from(account)).resolves.toMatchObject([
      { refreshToken: null },
    ]);
  });

  it("asks Apple nothing for an app that is not ours", async () => {
    const { post, sent } = await withSheet("apple-1");

    const response = await post("/apple/grant", {
      bundleId: "app.somebody.else",
      code: "once",
    });

    expect(response.status).toBe(400);
    expect(sent).toStrictEqual([]);
  });
});
