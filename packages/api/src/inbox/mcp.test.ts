import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { describe, expect, it } from "vitest";

import { answerItem } from "./items";
import { handleMcp } from "./mcp";
import type { PublicItem } from "./public";
import { createSource } from "./sources";
import { createTestRuntime } from "./test-support";

const MINUTE = 60_000;

const connect = async (key?: string) => {
  const harness = await createTestRuntime();
  const created = await createSource(harness.runtime.db, "usr_1", "OpenBot");
  const client = new Client({ name: "test-agent", version: "1.0.0" });
  await client.connect(
    new StreamableHTTPClientTransport(
      new URL(`${harness.runtime.baseUrl}/mcp`),
      {
        fetch: (url, init) =>
          handleMcp(harness.runtime, new Request(url, init)),
        requestInit: {
          headers: { authorization: `Bearer ${key ?? created.key}` },
        },
      }
    )
  );
  const call = async <Body>(name: string, args: Record<string, unknown>) => {
    const result = await client.callTool({ name, arguments: args });
    const [first] = result.content as { type: string; text: string }[];
    return {
      isError: result.isError ?? false,
      body: JSON.parse(first?.text ?? "null") as Body,
    };
  };
  return { ...harness, client, call };
};

const ask = {
  bot: "seo",
  dedupe_key: "weekly-goal",
  kind: "decision",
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

describe("MCP", () => {
  it("tells the agent the rules when it connects", async () => {
    const { client } = await connect();

    expect(client.getInstructions()).toContain("Never ask the owner");
  });

  it("files with blocks, lists, picks up the answer and resolves", async () => {
    const { runtime, call, advance } = await connect();

    const filed = await call<{ outcome: string; item: PublicItem }[]>(
      "file_items",
      { items: [ask] }
    );
    const [first] = filed.body;
    const waiting = await call<PublicItem[]>("list_items", {
      status: ["open"],
    });
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: first?.item.id ?? "",
      action: "yes",
      text: null,
      by: "owner",
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });
    advance(MINUTE);
    const answers = await call<{ items: PublicItem[]; next_cursor: string }>(
      "list_answers",
      {}
    );
    const resolved = await call<PublicItem>("resolve_item", {
      id: first?.item.id,
    });

    expect(first?.outcome).toBe("created");
    expect(first?.item.blocks).toStrictEqual(ask.blocks);
    expect(waiting.body.map((item) => item.id)).toStrictEqual([first?.item.id]);
    expect(answers.body.items[0]?.answer?.action).toBe("yes");
    expect(resolved.body.status).toBe("resolved");
  });

  it("returns the bundled-asks fix as a tool error", async () => {
    const { call } = await connect();

    const result = await call<{ error: { code: string; message: string } }>(
      "file_items",
      {
        items: [
          { ...ask, blocks: [], body: "- Raise the budget?\n- Hire a writer?" },
        ],
      }
    );

    expect(result.isError).toBeTruthy();
    expect(result.body.error.code).toBe("bundled_asks");
  });

  it("names the field to fix when an item breaks the schema", async () => {
    const { client } = await connect();

    const result = await client.callTool({
      name: "file_items",
      arguments: {
        items: [{ ...ask, blocks: [{ ...ask.blocks[0], curve: "monotone" }] }],
      },
    });

    expect(result.isError).toBeTruthy();
    expect(JSON.stringify(result.content)).toContain("items.0.blocks.0");
  });

  it("refuses an unknown key", async () => {
    await expect(connect("olk_wrong")).rejects.toThrow("unauthorized");
  });
});
