import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { SOURCE_CLAIM } from "@rebots/auth/mcp-grant";
import { oauthClient, oauthConsent } from "@rebots/db/schema/auth";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  ACT_NOW,
  AGENT_RULES,
  ANSWERS_WAIT,
  ASK_IN_CHAT,
  answersReady,
  SEVERAL_NAMES,
} from "./agent-rules";
import { answerItem } from "./items";
import { handleMcp } from "./mcp";
import type { VerifyOAuth } from "./mcp";
import type { InboxRuntime } from "./runtime";
import { createSource } from "./sources";
import { createTestRuntime } from "./test-support";
import { TOOLS } from "./tools";

const MINUTE = 60_000;

const filedItemSchema = z.object({
  outcome: z.string(),
  item: z.object({ id: z.string(), blocks: z.unknown() }),
});

const filedOneSchema = z.tuple([filedItemSchema]);

const TOKEN = "oauth-access-token";

// Stands in for Better Auth: TOKEN is valid and carries these claims.
const grantOf =
  (claims: Record<string, unknown>): VerifyOAuth =>
  (request, serve) =>
    request.headers.get("authorization") === `Bearer ${TOKEN}`
      ? serve(claims)
      : Promise.resolve(new Response(null, { status: 401 }));

const connect = async (
  claimsFor: (sourceId: string) => Record<string, unknown> = (sourceId) => ({
    sub: "usr_1",
    azp: "agent",
    [SOURCE_CLAIM]: sourceId,
  })
) => {
  const harness = await createTestRuntime();
  const { db } = harness.runtime;
  const created = await createSource(db, "usr_1", "OpenBot");
  await db
    .insert(oauthClient)
    .values({ id: "cli_row", clientId: "agent", redirectUris: [] });
  await db.insert(oauthConsent).values({
    id: "con_row",
    clientId: "agent",
    userId: "usr_1",
    referenceId: created.id,
    scopes: ["openid"],
  });
  const client = new Client({ name: "test-agent", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(
      new URL(`${harness.runtime.baseUrl}/mcp`),
      {
        fetch: (url, init) =>
          handleMcp(
            harness.runtime,
            new Request(url, init),
            grantOf(claimsFor(created.id))
          ),
        requestInit: { headers: { authorization: `Bearer ${TOKEN}` } },
      }
    )
  );
  const call = async (name: string, args: Record<string, unknown>) => {
    const result = await client.callTool({ name, arguments: args });
    const [first] = result.content;
    if (!first || first.type !== "text") {
      throw new Error(`Expected text content from ${name}`);
    }
    const body: unknown = JSON.parse(first.text);
    return {
      isError: result.isError ?? false,
      body,
    };
  };
  return { ...harness, client, call };
};

const ask = {
  bot: "seo",
  dedupe_key: "weekly-goal",
  title: "Set a weekly SEO goal?",
  body: "Search traffic has been flat for a month.",
  blocks: [
    {
      type: "chart",
      chart: "line",
      title: "Average position",
      unit: "position",
      better: "lower",
      x: ["Nov 23", "Nov 30", "Dec 7", "Dec 14"],
      series: [{ name: "Position", values: [3, 4, 2.4, 1] }],
    },
  ],
  actions: [
    { id: "yes", label: "Set it", style: "primary" },
    { id: "no", label: "Not now" },
  ],
};

/** Files the ask and returns every text of the result: the item first, then the reminders. */
const fileAsk = async (client: Client, dedupe_key = ask.dedupe_key) => {
  const { content } = await client.callTool({
    name: TOOLS.fileItems,
    arguments: { item: { ...ask, dedupe_key } },
  });
  return content.map((block) => (block.type === "text" ? block.text : ""));
};

const itemIdOf = ([filed = ""]: string[]) =>
  filedItemSchema.parse(JSON.parse(filed)).item.id;

const answerYes = (runtime: InboxRuntime, itemId: string) =>
  answerItem(runtime.db, {
    userId: "usr_1",
    itemId,
    action: "yes",
    text: null,
    by: "owner",
    baseUrl: runtime.baseUrl,
    now: runtime.now(),
  });

describe("MCP", () => {
  it("files with blocks, lists, picks up the answer and resolves", async () => {
    const { runtime, client, call, advance } = await connect();

    expect(client.getInstructions()).toBe(AGENT_RULES);

    const filed = await call(TOOLS.fileItems, { items: [ask] });
    const [first] = filedOneSchema.parse(filed.body);
    const waiting = await call(TOOLS.listItems, {
      status: ["open"],
    });
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: first.item.id,
      action: "yes",
      text: null,
      by: "owner",
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });
    advance(MINUTE);
    // Bots connected before the inbox kept count still send the cursor they had.
    const answers = await call(TOOLS.listAnswers, { since: "1798144044709" });
    const resolved = await call(TOOLS.resolveItem, {
      id: first.item.id,
    });

    expect(first).toStrictEqual({
      outcome: "created",
      item: { id: first.item.id, blocks: ask.blocks },
    });
    expect(waiting.body).toMatchObject([{ id: first.item.id }]);
    expect(answers.body).toMatchObject({
      items: [{ id: first.item.id, answer: { action: "yes" } }],
    });
    expect(resolved.body).toMatchObject({
      id: first.item.id,
      status: "resolved",
    });
  });

  it("files a single ask via item and rejects empty or ambiguous calls", async () => {
    const { client, call } = await connect();

    const { tools } = await client.listTools();
    const fileTool = tools.find((tool) => tool.name === TOOLS.fileItems);

    expect(fileTool?.inputSchema).toMatchObject({
      type: "object",
      properties: { item: {}, items: {} },
    });

    const filed = await call(TOOLS.fileItems, { item: ask });
    const parsed = filedItemSchema.parse(filed.body);

    expect(parsed).toStrictEqual({
      outcome: "created",
      item: { id: parsed.item.id, blocks: ask.blocks },
    });

    const empty = await client.callTool({
      name: TOOLS.fileItems,
      arguments: {},
    });
    const both = await client.callTool({
      name: TOOLS.fileItems,
      arguments: { item: ask, items: [ask] },
    });

    expect([empty.isError, both.isError]).toStrictEqual([true, true]);
  });

  it("reminds the agent to ask in chat only while an ask still waits", async () => {
    const { runtime, client } = await connect();

    const created = await fileAsk(client);
    await answerYes(runtime, itemIdOf(created));
    const answered = await fileAsk(client);
    const [, ...afterCreated] = created;
    const [, ...afterAnswered] = answered;

    expect(afterCreated).toStrictEqual([ASK_IN_CHAT, ANSWERS_WAIT]);
    expect(afterAnswered).toStrictEqual([]);
  });

  it("says with the next call that an earlier answer is ready, until it is picked up", async () => {
    const { runtime, client, advance } = await connect();
    await answerYes(runtime, itemIdOf(await fileAsk(client, "first")));
    const undoable = await fileAsk(client, "second");
    advance(MINUTE);
    const ready = await fileAsk(client, "third");
    const listed = await client.callTool({
      name: TOOLS.listAnswers,
      arguments: {},
    });
    const pickedUp = await fileAsk(client, "fourth");
    const nothing = await client.callTool({
      name: TOOLS.listAnswers,
      arguments: {},
    });

    const fact = answersReady(ask.bot, 1);

    expect(
      [undoable, ready, pickedUp].map((result) => result.includes(fact))
    ).toStrictEqual([false, true, false]);
    expect(listed.content).toContainEqual({ type: "text", text: ACT_NOW });
    expect(nothing.content).toHaveLength(1);
  });

  it.each([
    ["alone, under another case of its name", "SEO", undefined, false],
    ["next to another bot", "support", undefined, true],
    ["next to another bot, asking for its own", "support", "seo", false],
  ])(
    "says that names can be one bot's or several to a bot %s",
    async (_who, other, bot, isSaid) => {
      const { runtime, client, call, advance } = await connect();
      await call(TOOLS.fileItems, {
        items: [{ ...ask, bot: other, dedupe_key: "other" }],
      });
      await answerYes(runtime, itemIdOf(await fileAsk(client)));
      advance(MINUTE);

      const { content } = await client.callTool({
        name: TOOLS.listAnswers,
        arguments: { bot },
      });

      expect(
        content.some(
          (part) => part.type === "text" && part.text === SEVERAL_NAMES
        )
      ).toBe(isSaid);
    }
  );

  it("titles each tool in its annotations too, where some clients look for it", async () => {
    const { client } = await connect();

    const { tools } = await client.listTools();

    expect(tools.map(({ annotations }) => annotations?.title)).toStrictEqual(
      tools.map(({ title }) => title)
    );
  });

  it("declares as read-only only the tools that change nothing", async () => {
    const { client } = await connect();

    const { tools } = await client.listTools();
    const hints = Object.fromEntries(
      tools.map(({ name, annotations }) => [
        name,
        [annotations?.readOnlyHint, annotations?.destructiveHint],
      ])
    );

    expect(hints).toStrictEqual({
      [TOOLS.fileItems]: [false, true],
      [TOOLS.postUpdate]: [false, true],
      [TOOLS.listItems]: [true, false],
      [TOOLS.listAnswers]: [false, false],
      [TOOLS.resolveItem]: [false, true],
      [TOOLS.withdrawItem]: [false, true],
      [TOOLS.instantAnswers]: [false, false],
    });
  });

  it("returns the bundled-asks fix as a tool error", async () => {
    const { call } = await connect();

    const result = await call(TOOLS.fileItems, {
      items: [
        { ...ask, blocks: [], body: "- Raise the budget?\n- Hire a writer?" },
      ],
    });

    expect(result.isError).toBeTruthy();
    expect(result.body).toMatchObject({ error: { code: "bundled_asks" } });
  });

  it("names the field to fix when an item breaks the schema", async () => {
    const { client } = await connect();

    const result = await client.callTool({
      name: TOOLS.fileItems,
      arguments: {
        items: [{ ...ask, blocks: [{ ...ask.blocks[0], curve: "monotone" }] }],
      },
    });

    expect(result.isError).toBeTruthy();
    expect(JSON.stringify(result.content)).toContain("items.0.blocks.0");
  });

  it("answers 429 to a source that calls too often", async () => {
    const { call, spend } = await connect();
    spend("mcp");

    await expect(call(TOOLS.listItems, {})).rejects.toThrow("rate_limited");
  });

  it("refuses a grant for another owner's source", async () => {
    await expect(
      connect((sourceId) => ({
        sub: "usr_2",
        azp: "agent",
        [SOURCE_CLAIM]: sourceId,
      }))
    ).rejects.toThrow("This grant has no source");
  });
});
