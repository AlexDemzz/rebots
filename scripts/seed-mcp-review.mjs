// Fills the account OpenAI reviews the MCP server with: asks that wait, and answers to pick up,
// all under one platform. Safe to run again, before each review.
//
//   MCP_REVIEW_EMAIL=… MCP_REVIEW_PASSWORD=… node scripts/seed-mcp-review.mjs
//
// REBOTS_URL picks another server than rebots.app.

import { createHash, randomBytes } from "node:crypto";

const ORIGIN = process.env.REBOTS_URL ?? "https://rebots.app";
const CALLBACK = "http://127.0.0.1:7777/callback";
const PLATFORM = { name: "ChatGPT", logo: "openai" };

const button = (id, label, style = "default") => ({ id, label, style });

const WAITING = [
  {
    bot: "Support",
    kind: "approval",
    dedupe_key: "review-refund",
    title: "Refund the lamp that arrived broken?",
    body: "The customer sent a photo and asks for their $48 back. The order is nine days old, inside the 30-day window.",
    actions: [
      button("refund", "Refund", "primary"),
      button("replace", "Send a new one"),
    ],
  },
  {
    bot: "Travel",
    kind: "question",
    dedupe_key: "review-seat",
    title: "Window or aisle for the train on Friday?",
    actions: [button("window", "Window"), button("aisle", "Aisle")],
  },
  {
    bot: "Office",
    kind: "todo",
    dedupe_key: "review-courier",
    title: "Sign the new courier contract",
    body: "It is in your documents. Deliveries go on as usual until then.",
  },
];

const ANSWERED = [
  {
    bot: "Writer",
    kind: "decision",
    dedupe_key: "review-subject",
    title: "Which subject line for the spring newsletter?",
    body: "It goes to 2,400 readers. The text is ready.",
    actions: [
      button("shop", "Spring is in the shop", "primary"),
      button("arrivals", "Six new arrivals"),
    ],
    answer: "arrivals",
  },
  {
    bot: "Ops",
    kind: "approval",
    dedupe_key: "review-backups",
    title: "Delete the backups older than one year?",
    body: "They take 120 GB. The last twelve months are kept.",
    actions: [
      button("delete", "Delete", "danger"),
      button("keep", "Keep them", "primary"),
    ],
    answer: "keep",
  },
];

const cookies = new Map();

const send = async (path, init = {}) => {
  const response = await fetch(new URL(path, ORIGIN), {
    redirect: "manual",
    ...init,
    headers: {
      origin: ORIGIN,
      cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join(";"),
      ...init.headers,
    },
  });
  for (const cookie of response.headers.getSetCookie()) {
    const [name, ...value] = cookie.split(";")[0].split("=");
    cookies.set(name, value.join("="));
  }
  if (response.status >= 400) {
    throw new Error(`${path}: ${response.status} ${await response.text()}`);
  }
  return response;
};

const post = async (path, body, headers = {}) => {
  const response = await send(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  return response.json();
};

const rpc = {
  read: async (procedure) => {
    const response = await send(`/api/trpc/${procedure}`);
    const { result } = await response.json();
    return result.data.json;
  },
  write: async (procedure, input) => {
    const { result } = await post(`/api/trpc/${procedure}`, { json: input });
    return result.data.json;
  },
};

const connect = async (platformId) => {
  const { client_id: clientId } = await post("/api/auth/oauth2/register", {
    client_name: "Sample asks",
    application_type: "native",
    redirect_uris: [CALLBACK],
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code"],
    response_types: ["code"],
  });
  const verifier = randomBytes(32).toString("base64url");
  const query = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: CALLBACK,
    scope: "openid",
    state: "seed",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });
  const asked = await send(`/api/auth/oauth2/authorize?${query}`);
  const { url: consentUrl } = await asked.json();
  const consentPage = new URL(consentUrl, ORIGIN);
  const { url } = await post(
    "/api/auth/oauth2/consent",
    { accept: true, oauth_query: consentPage.search.slice(1) },
    { "x-rebots-source": platformId }
  );
  const exchanged = await send("/api/auth/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: clientId,
      code: new URL(url).searchParams.get("code"),
      redirect_uri: CALLBACK,
      code_verifier: verifier,
    }),
  });
  const { access_token: token } = await exchanged.json();
  return { clientId, token };
};

const fileItems = async (token, items) => {
  const response = await send("/mcp", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "file_items", arguments: { items } },
    }),
  });
  const text = await response.text();
  const { result } = JSON.parse(text.slice(text.indexOf("{")));
  if (result.isError) {
    throw new TypeError(result.content[0].text);
  }
  return JSON.parse(result.content[0].text);
};

const { MCP_REVIEW_EMAIL: email, MCP_REVIEW_PASSWORD: password } = process.env;
if (!email || !password) {
  throw new Error("Set MCP_REVIEW_EMAIL and MCP_REVIEW_PASSWORD");
}

await post("/api/auth/sign-in/review", { email, password });
const platforms = await rpc.read("sources.list");
const platform =
  platforms.find(({ name }) => name === PLATFORM.name) ??
  (await rpc.write("sources.create", PLATFORM));
const { clientId, token } = await connect(platform.id);

const filed = await fileItems(token, [
  ...WAITING,
  ...ANSWERED.map(({ answer: _answer, ...item }) => item),
]);
const toAnswer = filed
  .slice(WAITING.length)
  .map(({ outcome, item }, index) => ({
    outcome,
    id: item.id,
    action: ANSWERED[index].answer,
  }))
  .filter(({ outcome }) => outcome !== "already_answered");
await Promise.all(
  toAnswer.map(({ id, action }) =>
    rpc.write("inbox.answer", { id, action, text: null })
  )
);
await rpc.write("sources.disconnectAgent", { id: platform.id, clientId });

console.log(
  `${email}: ${filed.map(({ outcome }) => outcome).join(", ")}, ${toAnswer.length} answered`
);
