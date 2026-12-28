import type { ReplyAuthFormat } from "@rebots/db/inbox-types";
import { Webhook } from "standardwebhooks";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { runDueDeliveries } from "./deliveries";
import { itemInputSchema } from "./item-input";
import { answerItem } from "./items";
import { saveWebhook, testWebhook } from "./save-webhook";
import { sourceApi } from "./source-api";
import { createSource, loadOwnedSource } from "./sources";
import { createTestRuntime } from "./test-support";

const URL_OF_ROUTINE = "https://hooks.example.test/routine";
const SIGNING_SECRET = "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw";

const eventSchema = z.object({ eventId: z.string(), type: z.string() });

const setup = async () => {
  const harness = await createTestRuntime();
  const { runtime } = harness;
  const { id: sourceId } = await createSource(runtime.db, "usr_1", "Lune");

  const save = (
    replyUrl: string | null,
    replySecret?: string,
    replyAuth?: ReplyAuthFormat
  ) =>
    saveWebhook(runtime, {
      userId: "usr_1",
      sourceId,
      replyUrl,
      replySecret,
      replyAuth,
    });

  const load = () => loadOwnedSource(runtime.db, { userId: "usr_1", sourceId });

  /** The API as the next call of the bot sees it. */
  const api = async () => sourceApi(runtime, await load());

  const answers = async () => {
    const bot = await api();
    return bot.listAnswers({ limit: 50 });
  };

  const fileAndAnswer = async (key = "publish") => {
    const bot = await api();
    const [filed] = await bot.fileItems([
      itemInputSchema.parse({
        bot: "seo",
        dedupe_key: key,
        title: "Publish the post today?",
      }),
    ]);
    await answerItem(runtime.db, {
      userId: "usr_1",
      itemId: filed?.item.id ?? "",
      action: null,
      text: "Yes",
      by: "owner",
      baseUrl: runtime.baseUrl,
      now: runtime.now(),
    });
    harness.advance(10_000);
  };

  return { ...harness, save, load, answers, fileAndAnswer };
};

const refuse = () => new Response(null, { status: 401 });
const accept = () => new Response(null, { status: 200 });

describe("saving a webhook", () => {
  it.each([
    ["a plain key", "k-123"],
    ["the whole header", "Authorization: Bearer k-123"],
  ])("sends %s as a Bearer token", async (_name, key) => {
    const { save, requests } = await setup();

    await save(URL_OF_ROUTINE, key);

    expect(requests.map(({ headers }) => headers.authorization)).toStrictEqual([
      "Bearer k-123",
    ]);
  });

  it("signs with a whsec_ key, which it never sends", async () => {
    const { save, requests } = await setup();

    await save(URL_OF_ROUTINE, SIGNING_SECRET);

    const [request] = requests;

    expect(
      new Webhook(SIGNING_SECRET).verify(
        request?.body ?? "",
        request?.headers ?? {}
      )
    ).toMatchObject({ type: "inbox.test" });
    expect(JSON.stringify(request)).not.toContain(SIGNING_SECRET);
  });

  it("keeps the saved key for the same URL and never sends it to another", async () => {
    const { save, requests } = await setup();
    await save(URL_OF_ROUTINE, "k-123");

    await save(URL_OF_ROUTINE);
    await save("https://hooks.example.test/other");

    expect(requests.map(({ headers }) => headers.authorization)).toStrictEqual([
      "Bearer k-123",
      "Bearer k-123",
      undefined,
    ]);
  });

  it("leaves the answers to the bot while the test fails", async () => {
    const { save, answers, fileAndAnswer, respondWith } = await setup();
    respondWith(refuse);

    const { test } = await save(URL_OF_ROUTINE, "wrong");
    await fileAndAnswer();
    const page = await answers();

    expect(test).toMatchObject({ ok: false, status: 401 });
    expect(page.items).toMatchObject([{ dedupe_key: "publish" }]);
  });

  it("sends what was waiting once the test arrives, and leaves nothing to check for", async () => {
    const { runtime, save, answers, fileAndAnswer, requests, respondWith } =
      await setup();
    respondWith(refuse);
    await save(URL_OF_ROUTINE, "wrong");
    await fileAndAnswer();
    respondWith(accept);

    const { requeued } = await save(URL_OF_ROUTINE, "right");
    await runDueDeliveries(runtime);
    const page = await answers();

    expect(requeued).toBe(1);
    expect(
      eventSchema.parse(JSON.parse(requests.at(-1)?.body ?? ""))
    ).toStrictEqual({
      eventId: requests.at(-1)?.headers["webhook-id"],
      type: "inbox.item.answered",
    });
    expect(page).toStrictEqual({ items: [], unfinished: [], waiting: 0 });
  });

  it("stays on when a test of it meets an outage", async () => {
    const { runtime, save, fileAndAnswer, requests, respondWith } =
      await setup();
    await save(URL_OF_ROUTINE, "k-123");
    respondWith(() => new Response(null, { status: 503 }));

    const { test } = await save(URL_OF_ROUTINE);
    respondWith(accept);
    await fileAndAnswer();
    await runDueDeliveries(runtime);

    expect(test).toMatchObject({ ok: false, status: 503 });
    expect(requests.at(-1)?.body).toContain("inbox.item.answered");
  });

  it("goes back to the bot once the webhook refuses its key", async () => {
    const { runtime, save, answers, fileAndAnswer, respondWith } =
      await setup();
    await save(URL_OF_ROUTINE, "k-123");
    respondWith(refuse);
    await fileAndAnswer();
    await runDueDeliveries(runtime);
    await fileAndAnswer("later");

    const page = await answers();

    expect(page.items.map((filed) => filed.dedupe_key)).toStrictEqual([
      "publish",
      "later",
    ]);
  });

  it("is not paused by an answer sent with the key it replaced", async () => {
    const { runtime, save, answers, fileAndAnswer, respondWith } =
      await setup();
    await save(URL_OF_ROUTINE, "old");
    await fileAndAnswer();
    let isReplaced = false;
    respondWith(({ headers }) =>
      headers.authorization === "Bearer new" ? accept() : refuse()
    );
    const { fetch } = runtime;
    runtime.fetch = async (...request) => {
      if (!isReplaced) {
        isReplaced = true;
        await save(URL_OF_ROUTINE, "new");
      }
      return fetch(...request);
    };

    await runDueDeliveries(runtime);
    await fileAndAnswer("later");
    const page = await answers();

    expect(page.items.map((filed) => filed.dedupe_key)).not.toContain("later");
  });

  it("is turned on by a test alone, as released phone apps do", async () => {
    const { runtime, save, load, respondWith } = await setup();
    respondWith(refuse);
    await save(URL_OF_ROUTINE, "raw-secret", "standard-webhooks");
    respondWith(accept);

    const { test } = await testWebhook(runtime, await load());

    expect(test.ok).toBeTruthy();
    await expect(load()).resolves.toMatchObject({
      replyAuth: "standard-webhooks",
      replyDisabledAt: null,
    });
  });

  it("is not turned on by the test of the key it replaced", async () => {
    const { save, answers, fileAndAnswer, beforeNextUpdate, respondWith } =
      await setup();
    respondWith(({ headers }) => {
      if (headers.authorization === "Bearer good") {
        beforeNextUpdate(() => save(URL_OF_ROUTINE, "bad"));
        return accept();
      }
      return refuse();
    });
    await save(URL_OF_ROUTINE, "good");
    await fileAndAnswer();

    const page = await answers();

    expect(page.items).toHaveLength(1);
  });

  it("does not bring back a webhook turned off during its test", async () => {
    const { save, answers, fileAndAnswer, beforeNextUpdate, respondWith } =
      await setup();
    respondWith(() => {
      beforeNextUpdate(() => save(null));
      return accept();
    });
    await save(URL_OF_ROUTINE, "k-123");
    await fileAndAnswer();

    const page = await answers();

    expect(page.items).toHaveLength(1);
  });
});
