import { describe, expect, it } from "vitest";

import { itemInputSchema, updateInputSchema } from "./item-input";
import {
  GOT_IT,
  answerItem,
  contentVersion,
  getSourceItem,
  snoozeItem,
  undoAnswer,
} from "./items";
import { sourceApi } from "./source-api";
import { createSource, updateSourceReply } from "./sources";
import { createTestRuntime } from "./test-support";
import { countItems } from "./views";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const recap = {
  bot: "growth",
  series: "daily-recap",
  title: "Signups up 12% this week",
  body: "The new landing page brought most of them.",
};
const nextRecap = { ...recap, title: "Signups flat since yesterday" };

const setup = async ({ webhook = false }: { webhook?: boolean } = {}) => {
  const harness = await createTestRuntime();
  const { runtime } = harness;
  let source = await createSource(runtime.db, "usr_1", "OpenBot");
  if (webhook) {
    source = await updateSourceReply(runtime.db, {
      userId: "usr_1",
      sourceId: source.id,
      replyUrl: "https://hooks.example.test/answers",
      replyAuth: "none",
      replySecret: null,
      masterSecret: runtime.masterSecret,
      baseUrl: runtime.baseUrl,
    });
  }
  const api = sourceApi(runtime, source);
  const post = (input: unknown) =>
    api.postUpdate(updateInputSchema.parse(input));
  const respond = (
    itemId: string,
    {
      action = null,
      text = null,
      version,
    }: {
      action?: string | null;
      text?: string | null;
      version?: string;
    }
  ) =>
    answerItem(runtime.db, {
      userId: "usr_1",
      itemId,
      action,
      text,
      by: "owner",
      version,
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });
  const row = (id: string) => getSourceItem(runtime.db, source.id, id);
  const statusOf = async (id: string) => {
    const { status } = await row(id);
    return status;
  };
  return { ...harness, api, post, respond, row, statusOf };
};

describe("updates", () => {
  it("push nothing and leave the badge alone", async () => {
    const { runtime, post, requests, settle } = await setup();

    await post(recap);
    await settle();

    const { needs } = await countItems(runtime.db, "usr_1", runtime.now());

    expect(needs).toBe(0);
    expect(requests).toStrictEqual([]);
  });

  it("are never what a bot has to check on, or an ask it finds in its list", async () => {
    const { api, post } = await setup();
    await post(recap);

    await expect(api.listAnswers({ limit: 50 })).resolves.toMatchObject({
      waiting: 0,
    });
    await expect(api.listItems({ limit: 50 })).resolves.toStrictEqual([]);
  });

  it("take the place of an edition nobody read", async () => {
    const { post, row, advance } = await setup();
    const first = await post(recap);
    advance(DAY);

    const second = await post({ ...nextRecap, bot: "Growth" });

    expect(second).toMatchObject({ id: first.id, title: nextRecap.title });

    const { createdAt } = await row(first.id);

    expect(createdAt.getTime()).toBeGreaterThan(
      Date.parse(first.created_at ?? "")
    );
  });

  it("come back unread once a new edition follows one that was read", async () => {
    const { post, respond, row, statusOf, advance } = await setup();
    const { id } = await post(recap);
    await respond(id, { action: GOT_IT.id });

    await expect(statusOf(id)).resolves.toBe("resolved");

    advance(DAY);

    await post(recap);

    await expect(row(id)).resolves.toMatchObject({
      status: "open",
      seenAt: null,
    });
  });

  it("tell the bot nothing when they are read, even with a webhook", async () => {
    const { api, post, respond, requests, advance } = await setup({
      webhook: true,
    });
    const { id } = await post(recap);

    const { deliveryId } = await respond(id, { action: GOT_IT.id });
    advance(MINUTE);

    expect(deliveryId).toBeNull();
    expect(requests).toStrictEqual([]);
    await expect(api.listAnswers({ limit: 50 })).resolves.toMatchObject({
      items: [],
      waiting: 0,
    });
  });

  it("carry a reply back with their series, and the next edition leaves it alone", async () => {
    const { api, post, respond, statusOf, advance } = await setup();
    const { id } = await post(recap);
    await respond(id, { text: "Why did Tuesday drop?" });
    advance(DAY);

    const next = await post(nextRecap);
    const { items } = await api.listAnswers({ limit: 50 });

    expect(next.id).not.toBe(id);
    await expect(statusOf(next.id)).resolves.toBe("open");
    expect(items).toMatchObject([
      {
        id,
        series: "daily-recap",
        title: recap.title,
        answer: { action: null, text: "Why did Tuesday drop?" },
      },
    ]);
  });

  it("are not cleared by an owner who was reading the last edition", async () => {
    const { post, respond, row, statusOf } = await setup();
    const { id } = await post(recap);
    const version = await contentVersion(await row(id));
    await post(nextRecap);

    await expect(
      respond(id, { action: GOT_IT.id, version })
    ).rejects.toMatchObject({ code: "content_changed" });
    await expect(statusOf(id)).resolves.toBe("open");
  });

  it("can be put back after Got it, but not over a newer edition", async () => {
    const { runtime, post, respond, statusOf } = await setup();
    const undo = (itemId: string) =>
      undoAnswer(runtime.db, { userId: "usr_1", itemId, now: runtime.now() });
    const { id } = await post(recap);
    await respond(id, { action: GOT_IT.id });
    await undo(id);

    await expect(statusOf(id)).resolves.toBe("open");

    await respond(id, { text: "Thanks" });
    await post(nextRecap);

    await expect(undo(id)).rejects.toMatchObject({ code: "not_answerable" });
  });

  it("stay until the owner has read them", async () => {
    const { runtime, api, post, statusOf } = await setup();
    const { id } = await post(recap);

    await api.resolveItem(id);

    await expect(
      snoozeItem(runtime.db, {
        userId: "usr_1",
        itemId: id,
        until: new Date(runtime.now().getTime() + DAY),
        now: runtime.now(),
      })
    ).rejects.toMatchObject({ code: "invalid_request" });

    await expect(statusOf(id)).resolves.toBe("open");
  });

  it("are never overwritten by an ask filed with their id as its key", async () => {
    const { api, post, row } = await setup();
    const { id } = await post(recap);
    const ask = { bot: recap.bot, dedupe_key: id, title: "Refund Mara?" };

    await expect(
      api.fileItems([itemInputSchema.parse(ask)])
    ).rejects.toMatchObject({ code: "conflict" });

    await expect(row(id)).resolves.toMatchObject({ title: recap.title });
  });

  it("keep two bots with the same series apart", async () => {
    const { post } = await setup();
    const growth = await post(recap);

    const sales = await post({ ...recap, bot: "sales" });

    expect(sales.id).not.toBe(growth.id);
  });

  it("don't end the setup of a bot that has yet to ask its first question", async () => {
    const { runtime, api, post } = await setup();
    const lastFiledAt = async () => {
      const source = await runtime.db.query.source.findFirst();
      return source?.lastFiledAt;
    };

    await post(recap);

    await expect(lastFiledAt()).resolves.toBeNull();

    await api.fileItems([
      itemInputSchema.parse({ bot: "growth", dedupe_key: "q", title: "Ok?" }),
    ]);

    await expect(lastFiledAt()).resolves.not.toBeNull();
  });
});
