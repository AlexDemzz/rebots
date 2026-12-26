import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { createAuth } from "@rebots/auth";
import { mcpAccess } from "@rebots/auth/mcp-access";
import { CONSENT_SOURCE_HEADER, mcpResource } from "@rebots/auth/mcp-grant";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { handleMcp } from "./mcp";
import { createSource } from "./sources";
import { createTestRuntime } from "./test-support";
import { TOOLS } from "./tools";

const CALLBACK = "https://agent.example.test/callback";
const VERIFIER = "verifier-that-is-long-enough-for-pkce-1234567890";

const clientSchema = z.object({ client_id: z.string() });
const consentSchema = z.object({ url: z.url() });
const tokensSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
});

/** An agent that goes through the whole sign-in, and names the server it wants a token for or not. */
const connectAgent = async (names: {
  resource: boolean;
  callback?: string;
}) => {
  const { callback = CALLBACK } = names;
  const { runtime } = await createTestRuntime();
  const { baseUrl, db } = runtime;
  const resource: Record<string, string> = names.resource
    ? { resource: mcpResource(baseUrl) }
    : {};
  let code = "";
  const auth = createAuth(
    { BETTER_AUTH_URL: baseUrl, BETTER_AUTH_SECRET: runtime.masterSecret },
    db,
    (mail) => {
      ({ code } = mail);
      return Promise.resolve();
    }
  );
  let cookie = "";
  const call = (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set("origin", baseUrl);
    headers.set("cookie", cookie);
    return auth.handler(
      new Request(`${baseUrl}/api/auth${path}`, { ...init, headers })
    );
  };
  const post = (path: string, body: object, headers = {}) =>
    call(path, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify(body),
    });
  const askToken = async (grant: Record<string, string>) => {
    const response = await call("/oauth2/token", {
      method: "POST",
      body: new URLSearchParams({ ...grant, ...resource }),
    });
    return tokensSchema.parse(await response.json());
  };

  const email = "owner@example.test";
  await post("/email-otp/send-verification-otp", { email, type: "sign-in" });
  const signedIn = await post("/sign-in/email-otp", { email, otp: code });
  cookie = signedIn.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");

  const registered = await post("/oauth2/register", {
    client_name: "Agent",
    redirect_uris: [callback],
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
  });
  const { client_id: clientId } = clientSchema.parse(await registered.json());
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(VERIFIER)
  );
  const asked = await call(
    `/oauth2/authorize?${new URLSearchParams({
      response_type: "code",
      client_id: clientId,
      redirect_uri: callback,
      scope: "openid offline_access",
      code_challenge: Buffer.from(digest).toString("base64url"),
      code_challenge_method: "S256",
      state: "state",
      ...resource,
    })}`
  );
  const consentPage = new URL(asked.headers.get("location") ?? "", baseUrl);
  const source = await createSource(db, "usr_1", "ChatGPT");
  const allowed = await post(
    "/oauth2/consent",
    { accept: true, oauth_query: consentPage.search.slice(1) },
    { [CONSENT_SOURCE_HEADER]: source.id }
  );
  const { url } = consentSchema.parse(await allowed.json());
  const tokens = await askToken({
    grant_type: "authorization_code",
    client_id: clientId,
    code: new URL(url).searchParams.get("code") ?? "",
    redirect_uri: callback,
    code_verifier: VERIFIER,
  });

  return {
    tokens,
    refresh: (refreshToken: string) =>
      askToken({
        grant_type: "refresh_token",
        client_id: clientId,
        refresh_token: refreshToken,
      }),
    listTools: async (accessToken: string) => {
      const client = new Client({ name: "agent", version: "1.0.0" });
      await client.connect(
        new StreamableHTTPClientTransport(new URL(mcpResource(baseUrl)), {
          fetch: (input, init) =>
            handleMcp(
              runtime,
              new Request(input, init),
              mcpAccess(auth, baseUrl)
            ),
          requestInit: { headers: { authorization: `Bearer ${accessToken}` } },
        })
      );
      const { tools } = await client.listTools();
      return tools.map(({ name }) => name).toSorted();
    },
  };
};

describe(mcpAccess, () => {
  // ChatGPT leaves out the `resource` parameter, which Claude and Cursor send.
  it.each([{ resource: true }, { resource: false }])(
    "opens the tools to an agent that signed in, then refreshed ($resource)",
    async (names) => {
      const { tokens, refresh, listTools } = await connectAgent(names);
      const everyTool = Object.values(TOOLS).toSorted();

      await expect(listTools(tokens.access_token)).resolves.toStrictEqual(
        everyTool
      );

      const renewed = await refresh(tokens.refresh_token);

      await expect(listTools(renewed.access_token)).resolves.toStrictEqual(
        everyTool
      );
    }
  );

  // Cline listens on the owner's own computer, and registers without saying that it is a native app.
  it("opens the tools to a desktop agent that leaves out application_type", async () => {
    const { tokens, listTools } = await connectAgent({
      resource: true,
      callback: "http://127.0.0.1:1456/mcp/oauth/callback",
    });

    await expect(listTools(tokens.access_token)).resolves.toStrictEqual(
      Object.values(TOOLS).toSorted()
    );
  });
});
