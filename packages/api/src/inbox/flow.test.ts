import { delivery, item, source } from "@rebots/db/schema/inbox";
import { eq } from "drizzle-orm";
import { Webhook } from "standardwebhooks";
import { describe, expect, it } from "vitest";

import { CHECK_STEPS, WEBHOOK_WORKS, webhookSteps } from "./agent-rules";
import { decryptSecret, encryptSecret } from "./crypto";
import {
  purgeOldDeliveryPayloads,
  retryDeliveryNow,
  runDueDeliveries,
} from "./deliveries";
import { itemInputSchema } from "./item-input";
import {
  answerItem,
  contentVersion,
  expireDueItems,
  markSeen,
  requeueUnsent,
  snoozeItem,
  undoAnswer,
} from "./items";
import { runScheduledWork } from "./jobs";
import { assertOutboundUrl } from "./outbound-url";
import { mapSequentially } from "./sequential";
import { sourceApi } from "./source-api";
import { createSource, updateSourceReply } from "./sources";
import { createTestRuntime } from "./test-support";

const SIGNING_SECRET = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";
const MINUTE = 60_000;

const setup = async ({ webhook = true }: { webhook?: boolean } = {}) => {
  const harness = await createTestRuntime();
  let created = await createSource(harness.runtime.db, "usr_1", "OpenBot");
  if (webhook) {
    created = await updateSourceReply(harness.runtime.db, {
      userId: "usr_1",
      sourceId: created.id,
      replyUrl: "https://hooks.example.test/answers",
      replyAuth: "standard-webhooks",
      replySecret: SIGNING_SECRET,
      masterSecret: harness.runtime.masterSecret,
      baseUrl: harness.runtime.baseUrl,
    });
  }
  const api = sourceApi(harness.runtime, created);
  const file = (...inputs: unknown[]) =>
    api.fileItems(inputs.map((input) => itemInputSchema.parse(input)));
  const fileOne = async (input: unknown) => {
    const [result] = await file(input);
    if (!result) {
      throw new Error("Nothing was filed");
    }
    return result;
  };
  return { ...harness, sourceId: created.id, api, file, fileOne };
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
  it("returns the same item, updated, when the bot asks again", async () => {
    const { fileOne } = await setup();
    const first = await fileOne(ask);

    const again = await fileOne({
      ...ask,
      title: "Publish the Q4 post today, before 6pm?",
    });

    expect(first.outcome).toBe("created");
    expect(again).toMatchObject({
      outcome: "updated",
      item: {
        id: first.item.id,
        title: "Publish the Q4 post today, before 6pm?",
      },
    });
  });

  it("never gives a bot another bot's ask, or its answer, under the same key", async () => {
    const { api, fileOne, advance, runtime } = await setup();
    const seo = await fileOne(ask);
    const sales = await fileOne({ ...ask, bot: "sales", title: "Publish it?" });
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: seo.item.id,
      action: "publish",
      text: null,
      by: "owner",
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });
    advance(MINUTE);

    const salesAgain = await fileOne({ ...ask, bot: "sales" });
    const seoAgain = await fileOne({ ...ask, bot: "SEO" });

    expect(sales.outcome).toBe("created");
    expect(salesAgain).toMatchObject({
      outcome: "updated",
      item: { id: sales.item.id, answer: null },
    });
    expect(seoAgain).toMatchObject({
      outcome: "already_answered",
      item: { id: seo.item.id },
    });
    await expect(api.listItems({ limit: 10 })).resolves.toHaveLength(2);
  });

  it("refuses a bundle of questions and says where it is", async () => {
    const { fileOne } = await setup();

    await expect(
      fileOne({ ...ask, body: "1. Publish today?\n2. Also tweet it?" })
    ).rejects.toMatchObject({
      code: "bundled_asks",
      details: { index: 0, path: "body" },
    });
  });

  it("files several asks in one call as separate items", async () => {
    const { file } = await setup();

    const results = await file(ask, {
      ...ask,
      dedupe_key: "tweet-post-42",
      title: "Tweet the Q4 post?",
    });

    expect(new Set(results.map((result) => result.item.id)).size).toBe(2);
  });

  it("stores blocks as sent and clears them when the bot asks again without them", async () => {
    const { api, fileOne } = await setup();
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
        rows: [["rebots", 12]],
      },
    ];
    await fileOne({ ...ask, body: "Signups lag the goal.", blocks });
    const [stored] = await api.listItems({ limit: 1 });
    const again = await fileOne(ask);

    expect(stored?.blocks).toStrictEqual(blocks);
    expect(again.item.blocks).toStrictEqual([]);
  });
});

const answerAndDeliver = async () => {
  const harness = await setup();
  const { runtime, fileOne, requests, advance } = harness;
  const filed = await fileOne(ask);

  await answerItem(runtime.db, {
    userId: "usr_1",
    itemId: filed.item.id,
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

const lastFiledAt = async ({
  runtime,
  sourceId,
}: Awaited<ReturnType<typeof setup>>) => {
  const [row] = await runtime.db
    .select({ lastFiledAt: source.lastFiledAt })
    .from(source)
    .where(eq(source.id, sourceId));
  return row?.lastFiledAt;
};

describe("when a bot last filed a question", () => {
  it("counts a question, not a look at the inbox", async () => {
    const harness = await setup();
    await harness.api.listItems({ limit: 50 });
    await harness.api.listAnswers({ limit: 50 });

    await expect(lastFiledAt(harness)).resolves.toBeNull();

    await harness.fileOne(ask);

    await expect(lastFiledAt(harness)).resolves.toStrictEqual(
      harness.runtime.now()
    );
  });

  it("counts one that has its answer: a bot that connects again may repeat its test question", async () => {
    const harness = await setup();
    const { runtime, advance, fileOne } = harness;
    const first = await fileOne(ask);
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: first.item.id,
      action: "publish",
      text: null,
      by: "owner",
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });
    advance(MINUTE);
    const again = await fileOne(ask);

    expect(again.outcome).toBe("already_answered");
    await expect(lastFiledAt(harness)).resolves.toStrictEqual(runtime.now());
  });
});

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
    const { fileOne } = await answerAndDeliver();

    const again = await fileOne(ask);

    expect(again).toMatchObject({
      outcome: "already_answered",
      item: { status: "delivered", answer: { action: "hold" } },
    });
  });

  it("keeps retrying while the host is offline, with the same webhook id", async () => {
    const { runtime, fileOne, requests, respondWith, advance } = await setup();
    const filed = await fileOne(ask);
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: filed.item.id,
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
      .where(eq(item.id, filed.item.id));

    expect(row?.status).toBe("delivered");
  });

  it("pauses replies to a source whose endpoint answers 410", async () => {
    const { runtime, fileOne, respondWith, advance, sourceId } = await setup();
    const filed = await fileOne(ask);
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: filed.item.id,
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
  });

  it("lets the owner undo before the answer leaves", async () => {
    const { runtime, fileOne, requests, advance } = await setup();
    const filed = await fileOne(ask);
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: filed.item.id,
      action: "publish",
      text: null,
      by: "owner",
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });
    const reopened = await undoAnswer(runtime.db, {
      userId: "usr_1",
      itemId: filed.item.id,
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

const openAsk = async () => {
  const harness = await setup();
  const { runtime, fileOne } = harness;
  const filed = await fileOne(ask);
  const read = async () => {
    const [row] = await runtime.db
      .select()
      .from(item)
      .where(eq(item.id, filed.item.id));
    if (!row) {
      throw new Error("The item is gone");
    }
    return row;
  };
  const answer = (version?: string) =>
    answerItem(runtime.db, {
      userId: "usr_1",
      itemId: filed.item.id,
      action: "publish",
      text: null,
      by: "owner",
      version,
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });
  return {
    ...harness,
    read,
    answer,
    shown: await contentVersion(await read()),
  };
};

describe("an ask that changes while the owner reads it", () => {
  it.each([
    ["title", { title: "Publish the Q4 post and email it to everyone?" }],
    ["body", { body: "It now goes to the whole list." }],
    [
      "actions",
      { actions: [{ id: "publish", label: "Publish and email everyone" }] },
    ],
  ])("refuses an answer to the previous %s", async (_field, change) => {
    const { fileOne, read, answer, shown } = await openAsk();
    await fileOne({ ...ask, ...change });

    await expect(answer(shown)).rejects.toMatchObject({
      code: "content_changed",
    });
    await expect(read()).resolves.toMatchObject({
      status: "open",
      answer: null,
    });

    await answer(await contentVersion(await read()));

    await expect(read()).resolves.toMatchObject({ status: "answered" });
  });

  it("takes the answer when the item was only seen, or asked again with a new deadline", async () => {
    const { runtime, fileOne, read, answer, shown } = await openAsk();
    const { id } = await read();
    await markSeen(runtime.db, "usr_1", id, runtime.now());
    await fileOne({
      ...ask,
      expires_at: new Date(Date.now() + 60 * MINUTE).toISOString(),
    });

    await answer(shown);

    await expect(read()).resolves.toMatchObject({ status: "answered" });
  });

  it("refuses the answer when the change lands just before it is saved", async () => {
    const { fileOne, read, answer, shown, beforeNextUpdate } = await openAsk();
    beforeNextUpdate(() =>
      fileOne({ ...ask, title: "Publish the Q4 post tomorrow?" })
    );

    await expect(answer(shown)).rejects.toMatchObject({
      code: "content_changed",
    });
    await expect(read()).resolves.toMatchObject({ status: "open" });
  });

  it("keeps what the owner answered when the bot's update lands just after", async () => {
    const { fileOne, read, answer, shown, beforeNextUpdate } = await openAsk();
    beforeNextUpdate(() => answer(shown));

    const again = await fileOne({ ...ask, title: "Publish something else?" });

    expect(again).toMatchObject({
      outcome: "already_answered",
      item: { answer: { action: "publish" } },
    });
    await expect(read()).resolves.toMatchObject({
      title: ask.title,
      status: "answered",
    });
  });
});

const WEBHOOK_URL = "https://hooks.example.test/answers";

/** Saves or removes the webhook, and gives the API as the next call of the bot sees it. */
const saveWebhook = async (
  { runtime, sourceId }: Awaited<ReturnType<typeof setup>>,
  replyUrl: string | null
) =>
  sourceApi(
    runtime,
    await updateSourceReply(runtime.db, {
      userId: "usr_1",
      sourceId,
      replyUrl,
      replyAuth: "standard-webhooks",
      replySecret: SIGNING_SECRET,
      masterSecret: runtime.masterSecret,
      baseUrl: runtime.baseUrl,
    })
  );

/** A source without a webhook whose asks were all answered, past the time to undo. */
const setupAnswered = async (inputs: Record<string, unknown>[]) => {
  const harness = await setup({ webhook: false });
  const filed = await harness.file(
    ...inputs.map((input) => ({ ...ask, ...input }))
  );
  await mapSequentially(filed, ({ item: { id } }) => answerAs(harness, id));
  harness.advance(10_000);
  return harness;
};

const keys = (rows: { dedupe_key: string }[]) =>
  rows.map((row) => row.dedupe_key);

describe("pull-only sources", () => {
  it("hands each answer out once, to a caller that remembers nothing", async () => {
    const { api } = await setupAnswered([
      { dedupe_key: "a" },
      { dedupe_key: "b" },
    ]);

    const pages = await Promise.all([
      api.listAnswers({ limit: 50 }),
      api.listAnswers({ limit: 50 }),
    ]);
    const later = await api.listAnswers({ limit: 50 });

    expect(keys(pages.flatMap((page) => page.items)).toSorted()).toStrictEqual([
      "a",
      "b",
    ]);
    expect(later).toStrictEqual({ items: [], unfinished: [], waiting: 0 });
  });

  it("keeps the answers of one bot from another", async () => {
    const { api } = await setupAnswered([
      { dedupe_key: "a", bot: "seo" },
      { dedupe_key: "b", bot: "sales" },
    ]);

    const sales = await api.listAnswers({ bot: "sales", limit: 50 });
    const seo = await api.listAnswers({ bot: "SEO", limit: 50 });

    expect([keys(sales.items), keys(seo.items)]).toStrictEqual([["b"], ["a"]]);
  });

  it("reports an answer nobody resolved as unfinished, until it is resolved", async () => {
    const { api, advance } = await setupAnswered([{ dedupe_key: "a" }]);
    const taken = await api.listAnswers({ limit: 50 });

    advance(30 * MINUTE);
    const soon = await api.listAnswers({ limit: 50 });
    advance(31 * MINUTE);
    const later = await api.listAnswers({ limit: 50 });
    await api.resolveItem(taken.items[0]?.id ?? "");
    const done = await api.listAnswers({ limit: 50 });

    expect(
      [soon, later, done].map((page) => [
        keys(page.items),
        keys(page.unfinished),
      ])
    ).toStrictEqual([
      [[], []],
      [[], ["a"]],
      [[], []],
    ]);
  });

  it("counts an answer that can still be undone as waiting", async () => {
    const harness = await setup({ webhook: false });
    const filed = await harness.fileOne(ask);
    const open = await harness.api.listAnswers({ limit: 50 });
    await answerAs(harness, filed.item.id);
    const undoable = await harness.api.listAnswers({ limit: 50 });

    expect([open, undoable]).toStrictEqual([
      { items: [], unfinished: [], waiting: 1 },
      { items: [], unfinished: [], waiting: 1 },
    ]);
  });

  it("leaves an answer on its way to the webhook to the webhook", async () => {
    const harness = await setup();
    const filed = await harness.fileOne(ask);
    await answerAs(harness, filed.item.id);
    harness.advance(10_000);

    const page = await harness.api.listAnswers({ limit: 50 });

    expect(page).toStrictEqual({ items: [], unfinished: [], waiting: 0 });
  });

  it("asks for no more checks once an open ask was left alone for three days", async () => {
    const harness = await setup({ webhook: false });
    const filed = await harness.fileOne(ask);
    harness.advance(71 * 60 * MINUTE);
    const third = await harness.api.listAnswers({ limit: 50 });
    harness.advance(2 * 60 * MINUTE);
    const fourth = await harness.api.listAnswers({ limit: 50 });
    await answerAs(harness, filed.item.id);
    const answered = await harness.api.listAnswers({ limit: 50 });

    expect(
      [third, fourth, answered].map(({ waiting }) => waiting)
    ).toStrictEqual([1, 0, 1]);
  });

  it("reports an answer the webhook took and nobody resolved as unfinished", async () => {
    const harness = await setup();
    const filed = await harness.fileOne(ask);
    await answerAs(harness, filed.item.id);
    harness.advance(10_000);
    await runDueDeliveries(harness.runtime);
    harness.advance(61 * MINUTE);

    const page = await harness.api.listAnswers({ limit: 50 });

    expect([keys(page.items), keys(page.unfinished)]).toStrictEqual([
      [],
      [ask.dedupe_key],
    ]);
  });

  it("takes over an answer the webhook was still retrying when it is removed, and only once", async () => {
    const harness = await setup();
    harness.respondWith(() => new Response(null, { status: 503 }));
    const filed = await harness.fileOne(ask);
    await answerAs(harness, filed.item.id);
    harness.advance(10_000);
    await runDueDeliveries(harness.runtime);
    const noWebhook = await saveWebhook(harness, null);

    const page = await noWebhook.listAnswers({ limit: 50 });
    harness.respondWith(() => new Response(null, { status: 202 }));
    await saveWebhook(harness, WEBHOOK_URL);
    harness.advance(60 * MINUTE);
    await runDueDeliveries(harness.runtime);

    expect(keys(page.items)).toStrictEqual([ask.dedupe_key]);
    expect(harness.requests).toHaveLength(1);
  });
});

describe("setting up how answers get back", () => {
  it("gives the webhook steps or the check, and keeps what the bot said", async () => {
    const { runtime, api, sourceId } = await setup({ webhook: false });
    const setUp = async (webhook: boolean) => {
      const steps = await api.setUpAnswers(webhook);
      const [row] = await runtime.db
        .select({ said: source.takesWebhook })
        .from(source)
        .where(eq(source.id, sourceId));
      return { steps, said: row?.said };
    };

    await expect(setUp(true)).resolves.toStrictEqual({
      steps: webhookSteps(`${runtime.baseUrl}/sources/${sourceId}#webhook`),
      said: true,
    });
    await expect(setUp(false)).resolves.toStrictEqual({
      steps: CHECK_STEPS,
      said: false,
    });
  });

  it("has the bot create nothing while a webhook is on", async () => {
    const { api } = await setup();

    await expect(
      Promise.all([api.setUpAnswers(true), api.setUpAnswers(false)])
    ).resolves.toStrictEqual([WEBHOOK_WORKS, WEBHOOK_WORKS]);
  });
});

describe("deadlines", () => {
  it("tells a bot without a webhook once that its ask expired, and again if it asks again", async () => {
    const { runtime, api, fileOne, advance } = await setup({ webhook: false });
    const expireIt = async () => {
      await fileOne({
        ...ask,
        expires_at: new Date(runtime.now().getTime() + MINUTE).toISOString(),
      });
      advance(2 * MINUTE);
      await expireDueItems(runtime.db, runtime.baseUrl, runtime.now());
      const told = await api.listAnswers({ limit: 50 });
      const after = await api.listAnswers({ limit: 50 });
      return [told, after].map((page) =>
        page.items.map((row) => [row.status, row.answer])
      );
    };

    const first = await expireIt();
    const second = await expireIt();

    expect(first).toStrictEqual([[["expired", null]], []]);
    expect(second).toStrictEqual([[["expired", null]], []]);
  });

  const expireAsks = async (
    harness: Awaited<ReturnType<typeof setup>>,
    dedupeKeys: string[]
  ) => {
    const expires_at = new Date(
      harness.runtime.now().getTime() + MINUTE
    ).toISOString();
    const filed = await harness.file(
      ...dedupeKeys.map((dedupe_key) => ({ ...ask, dedupe_key, expires_at }))
    );
    harness.advance(2 * MINUTE);
    const { db, baseUrl, now } = harness.runtime;
    await expireDueItems(db, baseUrl, now());
    return filed;
  };

  it("lets a bot ask again after it resolved an expired ask", async () => {
    const harness = await setup({ webhook: false });
    const [expired] = await expireAsks(harness, [ask.dedupe_key]);
    await harness.api.resolveItem(expired?.item.id ?? "");

    const again = await harness.fileOne(ask);

    expect(again.outcome).toBe("reopened");
  });

  it("does not announce an ask that expired as an answer", async () => {
    const harness = await setup({ webhook: false });
    await expireAsks(harness, ["a"]);

    await expect(harness.api.answersReady([ask.bot])).resolves.toStrictEqual(
      []
    );
  });

  it("keeps the routine alive while expired asks are left to pick up", async () => {
    const harness = await setup({ webhook: false });
    await expireAsks(harness, ["a", "b", "c"]);

    const first = await harness.api.listAnswers({ limit: 2 });
    const second = await harness.api.listAnswers({ limit: 2 });

    expect([first.waiting, second.waiting]).toStrictEqual([1, 0]);
  });

  it.each([
    ["refused", 400, [ask.dedupe_key]],
    ["took", 202, []],
  ])(
    "lists an expired ask the webhook %s only if it missed it",
    async (_what, status, listed) => {
      const harness = await setup();
      harness.respondWith(() => new Response(null, { status }));
      await expireAsks(harness, [ask.dedupe_key]);
      const pending = await harness.api.listAnswers({ limit: 50 });
      await runDueDeliveries(harness.runtime);

      const settled = await harness.api.listAnswers({ limit: 50 });
      const withoutWebhook = await saveWebhook(harness, null);
      const later = await withoutWebhook.listAnswers({ limit: 50 });

      expect(
        [pending, settled, later].map((page) => keys(page.items))
      ).toStrictEqual([[], listed, []]);
    }
  );

  it("answers with the default action when the deadline passes", async () => {
    const { runtime, fileOne } = await setup();
    const deadline = new Date(runtime.now().getTime() + 60 * MINUTE);
    const filed = await fileOne({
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
      .where(eq(item.id, filed.item.id));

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

  it.each([
    ["another path", { replyUrl: "https://hooks.example.test/mine" }],
    ["another format", { replyAuth: "bearer" as const }],
  ])("do not follow the webhook to %s", async (_change, change) => {
    const { runtime, sourceId } = await setup();

    await expect(
      updateSourceReply(runtime.db, {
        userId: "usr_1",
        sourceId,
        replyUrl: "https://hooks.example.test/answers",
        replyAuth: "standard-webhooks",
        masterSecret: runtime.masterSecret,
        baseUrl: runtime.baseUrl,
        ...change,
      })
    ).rejects.toMatchObject({ code: "invalid_request" });
  });

  it("are gone once the webhook is removed", async () => {
    const { runtime, sourceId } = await setup();
    const settings = {
      userId: "usr_1",
      sourceId,
      replyAuth: "standard-webhooks" as const,
      masterSecret: runtime.masterSecret,
      baseUrl: runtime.baseUrl,
    };
    await updateSourceReply(runtime.db, { ...settings, replyUrl: null });

    await expect(
      updateSourceReply(runtime.db, {
        ...settings,
        replyUrl: "https://hooks.example.test/answers",
      })
    ).rejects.toMatchObject({ code: "invalid_request" });
  });

  it("stay when the webhook is saved again as it was", async () => {
    const { runtime, sourceId } = await setup();

    const saved = await updateSourceReply(runtime.db, {
      userId: "usr_1",
      sourceId,
      replyUrl: "https://hooks.example.test/answers",
      replyAuth: "standard-webhooks",
      masterSecret: runtime.masterSecret,
      baseUrl: runtime.baseUrl,
    });

    await expect(
      decryptSecret(saved.replySecret ?? "", runtime.masterSecret)
    ).resolves.toBe(SIGNING_SECRET);
  });

  it("are refused when they can't sign", async () => {
    const { runtime, sourceId } = await setup();

    await expect(
      updateSourceReply(runtime.db, {
        userId: "usr_1",
        sourceId,
        replyUrl: "https://hooks.example.test/answers",
        replyAuth: "standard-webhooks",
        replySecret: "whsec_cut-short_",
        masterSecret: runtime.masterSecret,
        baseUrl: runtime.baseUrl,
      })
    ).rejects.toMatchObject({ code: "invalid_request" });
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
  it.each([
    ["failed when the webhook rejects it", 400, "failed"],
    ["not sent when the webhook refuses the key", 401, "not_sent"],
  ])("are marked as %s", async (_name, status, deliveryState) => {
    const harness = await setup();
    const filed = await harness.fileOne(ask);
    await answerAs(harness, filed.item.id);
    harness.respondWith(() => new Response(null, { status }));
    harness.advance(10_000);
    await runDueDeliveries(harness.runtime);

    const row = await itemRow(harness, filed.item.id);

    expect(row?.status).toBe("answered");
    expect(row?.deliveryState).toBe(deliveryState);
  });

  it("fail at the first try when the saved secret can't be used", async () => {
    const harness = await setup();
    const filed = await harness.fileOne(ask);
    await answerAs(harness, filed.item.id);
    harness.advance(10_000);
    await runDueDeliveries({
      ...harness.runtime,
      masterSecret: "rotated-master-secret-rotated-master",
    });

    await expect(
      harness.runtime.db.select().from(delivery)
    ).resolves.toMatchObject([
      { status: "failed", attempts: 1, nextAttemptAt: null },
    ]);
    await expect(itemRow(harness, filed.item.id)).resolves.toMatchObject({
      deliveryState: "failed",
    });
    expect(harness.requests).toHaveLength(0);
  });

  it("can't be sent by a retry once the owner took them back", async () => {
    const harness = await setup();
    const filed = await harness.fileOne(ask);
    const { deliveryId } = await answerAs(harness, filed.item.id);
    await undoAnswer(harness.runtime.db, {
      userId: "usr_1",
      itemId: filed.item.id,
      now: harness.runtime.now(),
    });

    await expect(
      retryDeliveryNow(harness.runtime, "usr_1", deliveryId ?? "")
    ).resolves.toBeNull();
    expect(harness.requests).toHaveLength(0);
  });

  it("re-sends stranded answers once the webhook is saved again", async () => {
    const harness = await setup({ webhook: false });
    const filed = await harness.fileOne(ask);
    await answerAs(harness, filed.item.id);
    await updateSourceReply(harness.runtime.db, {
      userId: "usr_1",
      sourceId: harness.sourceId,
      replyUrl: "https://hooks.example.test/answers",
      replyAuth: "standard-webhooks",
      replySecret: SIGNING_SECRET,
      masterSecret: harness.runtime.masterSecret,
      baseUrl: harness.runtime.baseUrl,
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
      itemRow(harness, filed.item.id).then((row) => row?.status)
    ).resolves.toBe("delivered");
  });
});

describe("pull pickup and undo", () => {
  it("hides an answer from list_answers while it can still be undone", async () => {
    const harness = await setup({ webhook: false });
    const filed = await harness.fileOne(ask);
    await answerAs(harness, filed.item.id);

    const page = await harness.api.listAnswers({ limit: 50 });

    expect(page.items).toHaveLength(0);
  });

  it("records the pickup so the answer can no longer be undone", async () => {
    const harness = await setup({ webhook: false });
    const filed = await harness.fileOne(ask);
    await answerAs(harness, filed.item.id);
    harness.advance(10_000);
    await harness.api.listAnswers({ limit: 50 });

    await expect(
      itemRow(harness, filed.item.id).then((row) => row?.deliveryState)
    ).resolves.toBe("picked_up");
    await expect(
      undoAnswer(harness.runtime.db, {
        userId: "usr_1",
        itemId: filed.item.id,
        now: harness.runtime.now(),
      })
    ).rejects.toThrow("Too late to undo");
  });
});

describe("owner-side closing", () => {
  it("resolves a dismissed item once the bot has it", async () => {
    const harness = await setup();
    const filed = await harness.fileOne(ask);
    await answerAs(harness, filed.item.id, "dismissed");
    harness.advance(10_000);
    await runDueDeliveries(harness.runtime);

    await expect(
      itemRow(harness, filed.item.id).then((row) => row?.status)
    ).resolves.toBe("resolved");
  });

  it.each([
    ["the owner snoozes it for days", 7 * 24 * 60, 120, 105],
    ["little time is left", 60, 20, 10],
  ])(
    "wakes an ask in time to answer it when %s",
    async (_, snoozeFor, dueIn, wakesIn) => {
      const { runtime, fileOne, advance } = await setup();
      const start = runtime.now().getTime();
      const filed = await fileOne({
        ...ask,
        default_action: "hold",
        expires_at: new Date(start + dueIn * MINUTE).toISOString(),
      });
      await snoozeItem(runtime.db, {
        userId: "usr_1",
        itemId: filed.item.id,
        until: new Date(start + snoozeFor * MINUTE),
        now: runtime.now(),
      });

      advance((wakesIn - 1) * MINUTE);
      const asleep = await runScheduledWork(runtime);
      advance(MINUTE);
      const awake = await runScheduledWork(runtime);

      expect(asleep).toMatchObject({ woken: 0, settled: 0 });
      expect(awake).toMatchObject({ woken: 1, settled: 0 });
    }
  );

  it("wakes a snoozed ask when its bot moves the deadline closer", async () => {
    const { runtime, fileOne, advance } = await setup();
    const inMinutes = (minutes: number) =>
      new Date(runtime.now().getTime() + minutes * MINUTE);
    const filed = await fileOne(ask);
    await snoozeItem(runtime.db, {
      userId: "usr_1",
      itemId: filed.item.id,
      until: inMinutes(24 * 60),
      now: runtime.now(),
    });

    await fileOne({ ...ask, expires_at: inMinutes(3).toISOString() });
    advance(MINUTE);

    await expect(runScheduledWork(runtime)).resolves.toMatchObject({
      woken: 1,
      settled: 0,
    });
  });

  it("refuses to snooze an ask whose deadline is minutes away", async () => {
    const { runtime, fileOne } = await setup();
    const now = runtime.now();
    const filed = await fileOne({
      ...ask,
      expires_at: new Date(now.getTime() + 3 * MINUTE).toISOString(),
    });

    await expect(
      snoozeItem(runtime.db, {
        userId: "usr_1",
        itemId: filed.item.id,
        until: new Date(now.getTime() + 60 * MINUTE),
        now,
      })
    ).rejects.toThrow("too close");
  });
});

describe("delivery retention", () => {
  it("clears a delivered payload once it is 30 days old", async () => {
    const harness = await setup();
    const filed = await harness.fileOne(ask);
    await answerAs(harness, filed.item.id);
    harness.advance(10_000);
    await runDueDeliveries(harness.runtime);

    harness.advance(29 * 24 * 60 * MINUTE);

    await expect(
      purgeOldDeliveryPayloads(harness.runtime.db, harness.runtime.now())
    ).resolves.toBe(0);

    harness.advance(2 * 24 * 60 * MINUTE);

    await expect(
      purgeOldDeliveryPayloads(harness.runtime.db, harness.runtime.now())
    ).resolves.toBe(1);

    const [row] = await harness.runtime.db.select().from(delivery);

    expect(row?.status).toBe("delivered");
    expect(row?.payload).toBe("");
  });
});

describe("outbound URLs", () => {
  it("refuses an http:// webhook on a deployed inbox", async () => {
    const harness = await setup({ webhook: false });

    await expect(
      updateSourceReply(harness.runtime.db, {
        userId: "usr_1",
        sourceId: harness.sourceId,
        replyUrl: "http://hooks.example.test/answers",
        replyAuth: "standard-webhooks",
        replySecret: SIGNING_SECRET,
        masterSecret: harness.runtime.masterSecret,
        baseUrl: harness.runtime.baseUrl,
      })
    ).rejects.toThrow("Use an https:// address");
  });

  it("allows http:// hooks while running on http:// in dev", () => {
    expect(() =>
      assertOutboundUrl("http://localhost:4000/hook", "http://localhost:3001")
    ).not.toThrow();
  });
});
