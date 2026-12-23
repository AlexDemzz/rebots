import { createAuth } from "@rebots/auth";
import {
  CONSENT_SOURCE_HEADER,
  SOURCE_CLAIM,
  mcpResource,
} from "@rebots/auth/mcp-grant";
import {
  oauthClient,
  oauthConsent,
  oauthRefreshToken,
  user,
} from "@rebots/db/schema/auth";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { disconnectAgent, lastSourceOf, listAgents } from "./agents";
import {
  authenticateGrant,
  createSource,
  deleteSource,
  updateSourceIdentity,
} from "./sources";
import { createTestRuntime } from "./test-support";

const redirectSchema = z.object({
  redirect: z.literal(true),
  url: z.url(),
});

const tokenResponseSchema = z.object({
  access_token: z.string(),
});

const jwtPayloadSchema = z.object({
  sub: z.string(),
  azp: z.string(),
  [SOURCE_CLAIM]: z.string(),
});

const sha256Base64Url = async (value: string) => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );
  return Buffer.from(digest).toString("base64url");
};

const decodeJwtPayload = (jwt: string) => {
  const [, payload = ""] = jwt.split(".");
  return jwtPayloadSchema.parse(
    JSON.parse(Buffer.from(payload, "base64url").toString("utf-8"))
  );
};

const setupOAuthTest = async () => {
  const { runtime } = await createTestRuntime();
  const { db, baseUrl } = runtime;
  let lastCode = "";
  const auth = createAuth(
    {
      BETTER_AUTH_URL: baseUrl,
      BETTER_AUTH_SECRET: "test-secret-with-plenty-of-entropy-for-signing",
    },
    db,
    ({ code }) => {
      lastCode = code;
      return Promise.resolve();
    }
  );

  const call = (
    path: string,
    init: {
      method?: string;
      headers?: Record<string, string>;
      body?: string;
    } = {}
  ) =>
    auth.handler(
      new Request(`${baseUrl}${path}`, {
        method: init.method ?? "GET",
        headers: init.headers,
        body: init.body,
      })
    );

  // Sign in as usr_1 (owner@example.test) to obtain a real session cookie.
  const sent = await call("/api/auth/email-otp/send-verification-otp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "owner@example.test", type: "sign-in" }),
  });

  expect(sent.status).toBe(200);

  const signedIn = await call("/api/auth/sign-in/email-otp", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "owner@example.test", otp: lastCode }),
  });

  expect(signedIn.status).toBe(200);

  const cookie = signedIn.headers
    .getSetCookie()
    .map((entry) => entry.split(";")[0])
    .join("; ");

  const registerClient = async (name: string) => {
    const response = await call("/api/auth/oauth2/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_name: name,
        redirect_uris: ["https://agent.example.test/callback"],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      }),
    });

    expect(response.status).toBe(201);

    return z.object({ client_id: z.string() }).parse(await response.json())
      .client_id;
  };

  const startAuthorize = async (clientId: string, verifier: string) => {
    const challenge = await sha256Base64Url(verifier);
    const params = new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: "https://agent.example.test/callback",
      scope: "openid offline_access",
      resource: mcpResource(baseUrl),
      code_challenge: challenge,
      code_challenge_method: "S256",
      state: `state-${clientId}`,
    });
    const response = await call(`/api/auth/oauth2/authorize?${params}`, {
      headers: { cookie },
    });

    expect(response.status).toBe(302);

    const location = response.headers.get("location") ?? "";
    const consentUrl = new URL(location, baseUrl);

    expect(consentUrl.pathname).toBe("/oauth/consent");

    return consentUrl.search.slice(1);
  };

  const approveConsent = (oauthQuery: string, sourceId?: string) =>
    call("/api/auth/oauth2/consent", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie,
        ...(sourceId ? { [CONSENT_SOURCE_HEADER]: sourceId } : {}),
      },
      body: JSON.stringify({ accept: true, oauth_query: oauthQuery }),
    });

  const exchangeCode = async (
    clientId: string,
    code: string,
    verifier: string
  ) => {
    const response = await call("/api/auth/oauth2/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        code,
        redirect_uri: "https://agent.example.test/callback",
        code_verifier: verifier,
        resource: mcpResource(baseUrl),
      }).toString(),
    });

    expect(response.status).toBe(200);

    return tokenResponseSchema.parse(await response.json());
  };

  return {
    db,
    registerClient,
    startAuthorize,
    approveConsent,
    exchangeCode,
  };
};

describe(deleteSource, () => {
  it("revokes the source's OAuth grants and leaves the others", async () => {
    const { runtime } = await createTestRuntime();
    const { db } = runtime;
    const deleted = await createSource(db, "usr_1", "OpenBot");
    const kept = await createSource(db, "usr_1", "Grok Bot");

    await db.insert(oauthClient).values({
      id: "cli_row",
      clientId: "cli_1",
      redirectUris: ["https://agent.example.test/callback"],
    });
    const sourceIds = [deleted.id, kept.id];
    await db.insert(oauthConsent).values(
      sourceIds.map((sourceId) => ({
        id: `con_${sourceId}`,
        clientId: "cli_1",
        userId: "usr_1",
        referenceId: sourceId,
        scopes: ["openid"],
      }))
    );
    await db.insert(oauthRefreshToken).values(
      sourceIds.map((sourceId) => ({
        id: `ref_${sourceId}`,
        token: `refresh-${sourceId}`,
        clientId: "cli_1",
        userId: "usr_1",
        referenceId: sourceId,
        scopes: ["openid"],
      }))
    );

    await deleteSource(db, deleted.id);

    const consents = await db.select().from(oauthConsent);
    const tokens = await db.select().from(oauthRefreshToken);

    expect(consents.map((row) => row.referenceId)).toStrictEqual([kept.id]);
    expect(tokens.map((row) => row.referenceId)).toStrictEqual([kept.id]);
  });
});

describe("OAuth consent source binding", () => {
  it("refuses consent without a source header or for another owner's source", async () => {
    const { db, registerClient, startAuthorize, approveConsent } =
      await setupOAuthTest();
    await db.insert(user).values({
      id: "usr_2",
      name: "Other",
      email: "other@example.test",
    });
    const otherSource = await createSource(db, "usr_2", "Other Platform");
    const clientId = await registerClient("Claude");
    const oauthQuery = await startAuthorize(
      clientId,
      "verifier-reject-checks-12345678901234567890"
    );

    const missing = await approveConsent(oauthQuery);

    expect(missing.status).toBe(400);

    const foreign = await approveConsent(oauthQuery, otherSource.id);

    expect(foreign.status).toBe(400);
  });

  it("isolates concurrent consent tabs in the same session", async () => {
    const { db, registerClient, startAuthorize, approveConsent, exchangeCode } =
      await setupOAuthTest();
    const sourceA = await createSource(db, "usr_1", "OpenBot");
    const sourceB = await createSource(db, "usr_1", "Grok Bot");
    const clientA = await registerClient("Agent A");
    const clientB = await registerClient("Agent B");
    const verifierA = "verifier-tab-a-123456789012345678901234567890";
    const verifierB = "verifier-tab-b-123456789012345678901234567890";

    const [queryA, queryB] = await Promise.all([
      startAuthorize(clientA, verifierA),
      startAuthorize(clientB, verifierB),
    ]);

    const [consentA, consentB] = await Promise.all([
      approveConsent(queryA, sourceA.id),
      approveConsent(queryB, sourceB.id),
    ]);

    expect([consentA.status, consentB.status]).toStrictEqual([200, 200]);

    const codeA = new URL(
      redirectSchema.parse(await consentA.json()).url
    ).searchParams.get("code");
    const codeB = new URL(
      redirectSchema.parse(await consentB.json()).url
    ).searchParams.get("code");

    expect([Boolean(codeA), Boolean(codeB)]).toStrictEqual([true, true]);

    const [tokenA, tokenB] = await Promise.all([
      exchangeCode(clientA, codeA ?? "", verifierA),
      exchangeCode(clientB, codeB ?? "", verifierB),
    ]);

    expect([
      decodeJwtPayload(tokenA.access_token)[SOURCE_CLAIM],
      decodeJwtPayload(tokenB.access_token)[SOURCE_CLAIM],
    ]).toStrictEqual([sourceA.id, sourceB.id]);
  });
});

/** Connects an agent for real, and gives what its access token says on each call. */
const connectAgent = async (
  app: Awaited<ReturnType<typeof setupOAuthTest>>,
  name: string,
  sourceId: string
) => {
  const clientId = await app.registerClient(name);
  const verifier = `verifier-${name}-${"0".repeat(40)}`;
  const query = await app.startAuthorize(clientId, verifier);
  const consent = await app.approveConsent(query, sourceId);
  const { url } = redirectSchema.parse(await consent.json());
  const code = new URL(url).searchParams.get("code") ?? "";
  const token = await app.exchangeCode(clientId, code, verifier);
  const claims = decodeJwtPayload(token.access_token);
  return {
    userId: claims.sub,
    sourceId: claims[SOURCE_CLAIM],
    clientId: claims.azp,
  };
};

describe(disconnectAgent, () => {
  it("cuts one agent at once, though its access token is still valid", async () => {
    const app = await setupOAuthTest();
    const { db } = app;
    const shared = await createSource(db, "usr_1", "OpenBot");
    const cut = await connectAgent(app, "cut", shared.id);
    const kept = await connectAgent(app, "kept", shared.id);

    await expect(authenticateGrant(db, cut, new Date())).resolves.toMatchObject(
      { id: shared.id }
    );

    await disconnectAgent(db, cut);

    await expect(authenticateGrant(db, cut, new Date())).rejects.toMatchObject({
      code: "unauthorized",
    });
    await expect(
      authenticateGrant(db, kept, new Date())
    ).resolves.toMatchObject({ id: shared.id });
    await expect(listAgents(db, kept)).resolves.toMatchObject([
      {
        name: "kept",
        redirectUris: ["https://agent.example.test/callback"],
      },
    ]);

    const refreshTokens = await db.select().from(oauthRefreshToken);

    expect(refreshTokens.map((row) => row.clientId)).toStrictEqual([
      kept.clientId,
    ]);
  });

  it("leaves another owner's agent alone", async () => {
    const app = await setupOAuthTest();
    const shared = await createSource(app.db, "usr_1", "OpenBot");
    const grant = await connectAgent(app, "agent", shared.id);

    await expect(
      disconnectAgent(app.db, { ...grant, userId: "usr_2" })
    ).rejects.toMatchObject({ code: "not_found" });
    await expect(
      authenticateGrant(app.db, grant, new Date())
    ).resolves.toMatchObject({ id: shared.id });
  });

  it("remembers the source of an agent it knows, and none for a stranger", async () => {
    const app = await setupOAuthTest();
    const shared = await createSource(app.db, "usr_1", "OpenBot");
    const { clientId } = await connectAgent(app, "Claude", shared.id);
    const namesake = await app.registerClient("Claude");

    await expect(
      lastSourceOf(app.db, { userId: "usr_1", clientId })
    ).resolves.toBe(shared.id);
    await expect(
      lastSourceOf(app.db, { userId: "usr_1", clientId: namesake })
    ).resolves.toBeNull();
  });
});

describe("sign-in protection", () => {
  it("restricts sign-in and OTP sending when ALLOWED_EMAILS is configured", async () => {
    const { runtime } = await createTestRuntime();
    const sentTo: string[] = [];
    const auth = createAuth(
      {
        BETTER_AUTH_URL: runtime.baseUrl,
        BETTER_AUTH_SECRET: "test-secret-with-plenty-of-entropy-for-signing",
        ALLOWED_EMAILS: " Owner@Example.Test , second@example.test ",
      },
      runtime.db,
      ({ email }) => {
        sentTo.push(email);
        return Promise.resolve();
      }
    );

    const post = (path: string, body: unknown, ip = "203.0.113.10") =>
      auth.handler(
        new Request(`${runtime.baseUrl}${path}`, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "cf-connecting-ip": ip,
          },
          body: JSON.stringify(body),
        })
      );

    const blockedOtp = await post("/api/auth/email-otp/send-verification-otp", {
      email: "stranger@example.test",
      type: "sign-in",
    });

    expect(blockedOtp.status).toBe(403);
    expect(sentTo).toStrictEqual([]);

    const blockedSignIn = await post("/api/auth/sign-in/email-otp", {
      email: "stranger@example.test",
      otp: "123456",
    });

    expect(blockedSignIn.status).toBe(403);

    const allowedOtp = await post("/api/auth/email-otp/send-verification-otp", {
      email: "owner@example.test",
      type: "sign-in",
    });

    expect(allowedOtp.status).toBe(200);
    expect(sentTo).toStrictEqual(["owner@example.test"]);
  });

  it("rate-limits OTP requests per client IP using database storage", async () => {
    const { runtime } = await createTestRuntime();
    const auth = createAuth(
      {
        BETTER_AUTH_URL: runtime.baseUrl,
        BETTER_AUTH_SECRET: "test-secret-with-plenty-of-entropy-for-signing",
      },
      runtime.db,
      () => Promise.resolve()
    );

    const sendOtp = (ip: string) =>
      auth.handler(
        new Request(
          `${runtime.baseUrl}/api/auth/email-otp/send-verification-otp`,
          {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "cf-connecting-ip": ip,
            },
            body: JSON.stringify({
              email: "owner@example.test",
              type: "sign-in",
            }),
          }
        )
      );

    const first = await sendOtp("198.51.100.1");
    const second = await sendOtp("198.51.100.1");
    const third = await sendOtp("198.51.100.1");
    const fourth = await sendOtp("198.51.100.1");
    const otherIp = await sendOtp("198.51.100.2");

    expect([first.status, second.status, third.status]).toStrictEqual([
      200, 200, 200,
    ]);
    expect(fourth.status).toBe(429);
    expect(otherIp.status).toBe(200);
  });
});

describe("source identity", () => {
  it("renames a source and changes its logo", async () => {
    const { runtime } = await createTestRuntime();
    const created = await createSource(runtime.db, "usr_1", "Claude", "claude");

    const updated = await updateSourceIdentity(runtime.db, {
      userId: "usr_1",
      sourceId: created.id,
      name: "Home lab",
      logo: null,
    });

    expect(updated).toMatchObject({ name: "Home lab", logo: null });
  });

  it("refuses to change someone else's source", async () => {
    const { runtime } = await createTestRuntime();
    const created = await createSource(runtime.db, "usr_1", "Claude", "claude");

    await expect(
      updateSourceIdentity(runtime.db, {
        userId: "usr_2",
        sourceId: created.id,
        name: "Mine now",
        logo: null,
      })
    ).rejects.toMatchObject({ code: "not_found" });
  });
});
