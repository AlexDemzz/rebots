import { delivery, item, source } from "@openloops/db/schema/inbox";
import { eq } from "drizzle-orm";
import { Webhook } from "standardwebhooks";
import { describe, expect, it } from "vitest";

import { decryptSecret, encryptSecret } from "./crypto";
import { runDueDeliveries } from "./deliveries";
import {
  answerItem,
  expireDueItems,
  requeueUnsent,
  snoozeItem,
  undoAnswer,
} from "./items";
import type { PublicItem } from "./public";
import { handleInboxApi } from "./rest";
import { createSource, updateSourceReply } from "./sources";
import { createTestRuntime } from "./test-support";

const SIGNING_SECRET = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";
const MINUTE = 60_000;

interface AnswersBody {
  items: PublicItem[];
  next_cursor: string | null;
}

interface ApiBody {
  outcome: string;
  item: PublicItem;
  items: { outcome: string; item: PublicItem }[];
  error: { code: string; message: string; hint?: string; details?: unknown };
}

const setup = async ({ webhook = true }: { webhook?: boolean } = {}) => {
  const harness = await createTestRuntime();
  const created = await createSource(harness.runtime.db, "usr_1", "OpenBot");
  if (webhook) {
    await updateSourceReply(harness.runtime.db, {
      userId: "usr_1",
      sourceId: created.source.id,
      replyUrl: "https://hooks.example.test/answers",
      replyAuth: "standard-webhooks",
      replySecret: SIGNING_SECRET,
      masterSecret: harness.runtime.masterSecret,
    });
  }

  const call = async <Body = ApiBody>(
    method: string,
    path: string,
    body?: unknown,
    key = created.key
  ) => {
    const response = await handleInboxApi(
      harness.runtime,
      new Request(`${harness.runtime.baseUrl}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${key}`,
          "content-type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    );
    return { status: response.status, json: await response.json<Body>() };
  };

  return { ...harness, sourceId: created.source.id, call };
};

const ask = {
  bot: "seo",
  dedupe_key: "publish-post-42",
  kind: "decision",
  title: "Publish the Q4 post today?",
  actions: [
    { id: "publish", label: "Publish", style: "primary" },
    { id: "hold", label: "Hold" },
  ],
  context: { post: 42 },
};

describe("filing items", () => {
  it("creates an item", async () => {
    const { call } = await setup();
    const first = await call("POST", "/api/v1/items", ask);

    expect(first.status).toBe(201);
    expect(first.json.outcome).toBe("created");
  });

  it("returns the same item, updated, when the bot asks again", async () => {
    const { call } = await setup();
    const first = await call("POST", "/api/v1/items", ask);

    const again = await call("POST", "/api/v1/items", {
      ...ask,
      title: "Publish the Q4 post today, before 6pm?",
    });

    expect(again.status).toBe(200);
    expect(again.json.outcome).toBe("updated");
    expect(again.json.item.id).toBe(first.json.item.id);
    expect(again.json.item.title).toBe(
      "Publish the Q4 post today, before 6pm?"
    );
  });

  it("refuses a bundle of questions with a 422 that tells the bot how to split", async () => {
    const { call } = await setup();
    const response = await call("POST", "/api/v1/items", {
      ...ask,
      body: "1. Publish today?\n2. Also tweet it?",
    });

    expect(response.status).toBe(422);
    expect(response.json.error).toMatchObject({
      code: "bundled_asks",
      details: { path: "body" },
    });
  });

  it("files several asks sent as an array as separate items", async () => {
    const { call } = await setup();
    const response = await call("POST", "/api/v1/items", [
      ask,
      { ...ask, dedupe_key: "tweet-post-42", title: "Tweet the Q4 post?" },
    ]);

    expect(response.status).toBe(201);
    expect(response.json.items).toHaveLength(2);
  });

  it("stores blocks as sent and clears them when the bot asks again without them", async () => {
    const { call } = await setup();
    const blocks = [
      {
        type: "stats",
        items: [
          { value: "2/wk", label: "Signups", note: "Goal 5", tone: "bad" },
        ],
      },
      {
        type: "table",
        columns: ["Query", "Clicks"],
        rows: [["openloops", 12]],
      },
    ];
    const first = await call("POST", "/api/v1/items", {
      ...ask,
      body: "Signups lag the goal.",
      blocks,
    });
    const read = await call("GET", `/api/v1/items/${first.json.item.id}`);
    const again = await call("POST", "/api/v1/items", ask);

    expect(read.json.item.blocks).toStrictEqual(blocks);
    expect(again.json.item.blocks).toStrictEqual([]);
  });

  it("rejects a wrong key", async () => {
    const { call } = await setup();
    const response = await call(
      "POST",
      "/api/v1/items",
      ask,
      "olk_thisKeyDoesNotExistAnywhere1234567890"
    );

    expect(response.status).toBe(401);
  });
});

const answerAndDeliver = async () => {
  const harness = await setup();
  const { runtime, call, requests, advance } = harness;
  const filed = await call("POST", "/api/v1/items", ask);

  await answerItem(runtime.db, {
    userId: "usr_1",
    itemId: filed.json.item.id,
    action: "hold",
    text: "Wait for the new screenshots",
    by: "owner",
    baseUrl: runtime.baseUrl,
    now: runtime.now(),
  });

  await runDueDeliveries(runtime);
  const sentBeforeUndoWindow = requests.length;

  advance(10_000);
  await runDueDeliveries(runtime);

  return { ...harness, sentBeforeUndoWindow };
};

describe("answering and delivery", () => {
  it("holds the webhook until the undo window has passed", async () => {
    const { requests, sentBeforeUndoWindow } = await answerAndDeliver();

    expect(sentBeforeUndoWindow).toBe(0);
    expect(requests).toHaveLength(1);
  });

  it("delivers the owner's answer as a signed webhook", async () => {
    const { requests } = await answerAndDeliver();

    const [sent] = requests;
    const payload = new Webhook(SIGNING_SECRET).verify(
      sent?.body ?? "",
      sent?.headers ?? {}
    ) as {
      type: string;
      data: { answer: { action: string; text: string }; context: unknown };
    };

    expect(payload.type).toBe("inbox.item.answered");
    expect(payload.data.answer).toMatchObject({
      action: "hold",
      text: "Wait for the new screenshots",
    });
    expect(payload.data.context).toStrictEqual({ post: 42 });
  });

  it("shows the bot its answer when it asks again", async () => {
    const { call } = await answerAndDeliver();

    const again = await call("POST", "/api/v1/items", ask);

    expect(again.json.outcome).toBe("already_answered");
    expect(again.json.item.status).toBe("delivered");
    expect(again.json.item.answer?.action).toBe("hold");
  });

  it("keeps retrying while the host is offline, with the same webhook id", async () => {
    const { runtime, call, requests, respondWith, advance } = await setup();
    const filed = await call("POST", "/api/v1/items", ask);
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: filed.json.item.id,
      action: "publish",
      text: null,
      by: "owner",
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });

    respondWith(() => new Response(null, { status: 503 }));
    advance(10_000);
    await runDueDeliveries(runtime);
    advance(2 * MINUTE);
    await runDueDeliveries(runtime);

    respondWith(() => new Response(null, { status: 202 }));
    advance(10 * MINUTE);
    await runDueDeliveries(runtime);

    expect(requests).toHaveLength(3);
    expect(
      new Set(requests.map((request) => request.headers["webhook-id"])).size
    ).toBe(1);

    const [row] = await runtime.db
      .select()
      .from(item)
      .where(eq(item.id, filed.json.item.id));

    expect(row?.status).toBe("delivered");
  });

  it("pauses replies to a source whose endpoint answers 410", async () => {
    const { runtime, call, respondWith, advance, sourceId } = await setup();
    const filed = await call("POST", "/api/v1/items", ask);
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: filed.json.item.id,
      action: "publish",
      text: null,
      by: "owner",
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });
    respondWith(() => new Response(null, { status: 410 }));
    advance(10_000);
    await runDueDeliveries(runtime);

    const [row] = await runtime.db
      .select()
      .from(source)
      .where(eq(source.id, sourceId));

    expect(row?.replyDisabledAt).not.toBeNull();

    const whoami = await call<{ replies: string }>("GET", "/api/v1/whoami");

    expect(whoami.json.replies).toBe("paused");
  });

  it("lets the owner undo before the answer leaves", async () => {
    const { runtime, call, requests, advance } = await setup();
    const filed = await call("POST", "/api/v1/items", ask);
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: filed.json.item.id,
      action: "publish",
      text: null,
      by: "owner",
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });
    const reopened = await undoAnswer(runtime.db, {
      userId: "usr_1",
      itemId: filed.json.item.id,
      now: runtime.now(),
    });

    expect(reopened.status).toBe("open");

    advance(MINUTE);
    await runDueDeliveries(runtime);

    expect(requests).toHaveLength(0);

    const deliveries = await runtime.db.select().from(delivery);

    expect(deliveries.every((row) => row.status === "cancelled")).toBeTruthy();
  });
});

describe("pull-only sources", () => {
  it("serves answers through /answers with a cursor", async () => {
    const { runtime, call, advance } = await setup({ webhook: false });
    const filed = await call("POST", "/api/v1/items", ask);
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: filed.json.item.id,
      action: "publish",
      text: null,
      by: "owner",
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });

    advance(10_000);
    const page = await call<AnswersBody>("GET", "/api/v1/answers");

    expect(page.json.items).toHaveLength(1);
    expect(page.json.items[0]?.answer?.action).toBe("publish");

    advance(MINUTE);
    const next = await call<AnswersBody>(
      "GET",
      `/api/v1/answers?since=${page.json.next_cursor}`
    );

    expect(next.json.items).toHaveLength(0);
  });
});

describe("deadlines", () => {
  it("answers with the default action when the deadline passes", async () => {
    const { runtime, call } = await setup();
    const deadline = new Date(runtime.now().getTime() + 60 * MINUTE);
    const filed = await call("POST", "/api/v1/items", {
      ...ask,
      default_action: "hold",
      expires_at: deadline.toISOString(),
    });

    const result = await expireDueItems(
      runtime.db,
      runtime.baseUrl,
      new Date(deadline.getTime() + MINUTE)
    );

    expect(result.map((outcome) => outcome.kind)).toStrictEqual(["answered"]);

    const [row] = await runtime.db
      .select()
      .from(item)
      .where(eq(item.id, filed.json.item.id));

    expect(row?.answer).toMatchObject({ action: "hold", by: "default" });
  });
});

describe("reply secrets", () => {
  it("cannot be read back with another master secret", async () => {
    const sealed = await encryptSecret(
      "whsec_abc",
      "master-one-master-one-master-one"
    );

    await expect(
      decryptSecret(sealed, "master-one-master-one-master-one")
    ).resolves.toBe("whsec_abc");
    await expect(
      decryptSecret(sealed, "master-two-master-two-master-two")
    ).rejects.toThrow("The operation failed for an operation-specific reason");
  });
});

const answerAs = (
  harness: Awaited<ReturnType<typeof setup>>,
  itemId: string,
  action: string | null = "publish",
  text: string | null = null
) =>
  answerItem(harness.runtime.db, {
    userId: "usr_1",
    itemId,
    action,
    text,
    by: "owner",
    baseUrl: harness.runtime.baseUrl,
    now: harness.runtime.now(),
  });

const itemRow = async (
  harness: Awaited<ReturnType<typeof setup>>,
  id: string
) => {
  const [row] = await harness.runtime.db
    .select()
    .from(item)
    .where(eq(item.id, id));
  return row;
};

describe("answers that don't arrive", () => {
  it("marks an answer as failed when the webhook rejects it for good", async () => {
    const harness = await setup();
    const filed = await harness.call("POST", "/api/v1/items", ask);
    await answerAs(harness, filed.json.item.id);
    harness.respondWith(() => new Response(null, { status: 401 }));
    harness.advance(10_000);
    await runDueDeliveries(harness.runtime);

    const row = await itemRow(harness, filed.json.item.id);

    expect(row?.status).toBe("answered");
    expect(row?.deliveryState).toBe("failed");
  });

  it("re-sends stranded answers once the webhook is saved again", async () => {
    const harness = await setup({ webhook: false });
    const filed = await harness.call("POST", "/api/v1/items", ask);
    await answerAs(harness, filed.json.item.id);
    await updateSourceReply(harness.runtime.db, {
      userId: "usr_1",
      sourceId: harness.sourceId,
      replyUrl: "https://hooks.example.test/answers",
      replyAuth: "standard-webhooks",
      replySecret: SIGNING_SECRET,
      masterSecret: harness.runtime.masterSecret,
    });

    const requeued = await requeueUnsent(harness.runtime.db, {
      sourceId: harness.sourceId,
      baseUrl: harness.runtime.baseUrl,
      now: harness.runtime.now(),
    });
    await runDueDeliveries(harness.runtime);

    expect(requeued).toBe(1);
    expect(harness.requests).toHaveLength(1);
    await expect(
      itemRow(harness, filed.json.item.id).then((row) => row?.status)
    ).resolves.toBe("delivered");
  });
});

describe("pull pickup and undo", () => {
  it("hides an answer from /answers while it can still be undone", async () => {
    const harness = await setup({ webhook: false });
    const filed = await harness.call("POST", "/api/v1/items", ask);
    await answerAs(harness, filed.json.item.id);

    const page = await harness.call<AnswersBody>("GET", "/api/v1/answers");

    expect(page.json.items).toHaveLength(0);
  });

  it("records the pickup so the answer can no longer be undone", async () => {
    const harness = await setup({ webhook: false });
    const filed = await harness.call("POST", "/api/v1/items", ask);
    await answerAs(harness, filed.json.item.id);
    harness.advance(10_000);
    await harness.call<AnswersBody>("GET", "/api/v1/answers");

    await expect(
      itemRow(harness, filed.json.item.id).then((row) => row?.deliveryState)
    ).resolves.toBe("picked_up");
    await expect(
      undoAnswer(harness.runtime.db, {
        userId: "usr_1",
        itemId: filed.json.item.id,
        now: harness.runtime.now(),
      })
    ).rejects.toThrow("Too late to undo");
  });
});

describe("owner-side closing", () => {
  it("resolves a dismissed item once the bot has it", async () => {
    const harness = await setup();
    const filed = await harness.call("POST", "/api/v1/items", ask);
    await answerAs(harness, filed.json.item.id, "dismissed");
    harness.advance(10_000);
    await runDueDeliveries(harness.runtime);

    await expect(
      itemRow(harness, filed.json.item.id).then((row) => row?.status)
    ).resolves.toBe("resolved");
  });

  it("never snoozes past the deadline", async () => {
    const harness = await setup();
    const deadline = new Date(harness.runtime.now().getTime() + 2 * MINUTE);
    const filed = await harness.call("POST", "/api/v1/items", {
      ...ask,
      expires_at: deadline.toISOString(),
    });

    const snoozed = await snoozeItem(harness.runtime.db, {
      userId: "usr_1",
      itemId: filed.json.item.id,
      until: new Date(deadline.getTime() + 24 * 60 * MINUTE),
    });

    expect(snoozed.snoozedUntil?.getTime()).toBe(deadline.getTime());
  });
});
