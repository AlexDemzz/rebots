import { user } from "@rebots/db/schema/auth";
import { delivery, item } from "@rebots/db/schema/inbox";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { itemInputSchema } from "./item-input";
import { MAX_OPEN_ITEMS } from "./items";
import { runScheduledWork } from "./jobs";
import { mapSequentially } from "./sequential";
import { sourceApi } from "./source-api";
import { MAX_SOURCES, createSource } from "./sources";
import { createTestRuntime } from "./test-support";

const MINUTE = 60_000;

const ask = (dedupeKey: string) =>
  itemInputSchema.parse({
    bot: "seo",
    dedupe_key: dedupeKey,
    title: "Publish the post?",
  });

/** An owner with one ask, and a neighbour on the same server whose rows are due first. */
const setUp = async () => {
  const harness = await createTestRuntime();
  const { db } = harness.runtime;
  await db
    .insert(user)
    .values({ id: "usr_2", name: "Busy", email: "busy@example.test" });
  const mine = await createSource(db, "usr_1", "Mine");
  const theirs = await createSource(db, "usr_2", "Theirs");
  const now = harness.runtime.now().getTime();
  /** Rows as the inbox stores them, due one after the other. */
  const rows = (owner: typeof mine, total: number, dueAt = now) =>
    Array.from({ length: total }, (_, index) => ({
      id: `${owner.id}_${index}`,
      userId: owner.userId,
      sourceId: owner.id,
      bot: "seo",
      dedupeKey: `key-${index}`,
      kind: "question" as const,
      title: "Publish the post?",
      actions: [],
      expiresAt: new Date(dueAt + index),
    }));
  return { ...harness, db, mine, theirs, now, rows };
};

describe("scheduled work shared by every account", () => {
  it("settles everyone's first deadline before anyone's hundredth", async () => {
    const { runtime, db, mine, theirs, now, rows, advance } = await setUp();
    await db.insert(item).values(rows(theirs, 300));
    await db.insert(item).values(rows(mine, 1, now + MINUTE / 2));
    advance(MINUTE);

    await runScheduledWork(runtime);

    await expect(
      db.select().from(item).where(eq(item.sourceId, mine.id))
    ).resolves.toMatchObject([{ status: "expired" }]);
  });

  it("sends everyone's first answer before anyone's fiftieth", async () => {
    const { runtime, db, mine, theirs, now, advance } = await setUp();
    const deliveries = (owner: typeof mine, total: number, dueAt: number) =>
      Array.from({ length: total }, (_, index) => ({
        id: `${owner.id}_${index}`,
        userId: owner.userId,
        sourceId: owner.id,
        eventType: "inbox.item.answered",
        payload: "{}",
        nextAttemptAt: new Date(dueAt + index),
      }));
    await db.insert(delivery).values(deliveries(theirs, 120, now));
    await db.insert(delivery).values(deliveries(mine, 1, now + MINUTE / 2));
    advance(MINUTE);

    await runScheduledWork(runtime);

    // Neither has a webhook, so an attempt gives it up.
    await expect(
      db.select().from(delivery).where(eq(delivery.sourceId, mine.id))
    ).resolves.toMatchObject([{ status: "abandoned" }]);
  });

  it("goes on after an ask that can't be settled", async () => {
    const { runtime, db, mine, rows, advance, beforeNextUpdate } =
      await setUp();
    await db.insert(item).values(rows(mine, 2));
    advance(MINUTE);
    beforeNextUpdate(() => Promise.reject(new Error("The database is busy")));

    await runScheduledWork(runtime);

    const left = await db.select().from(item).where(eq(item.status, "open"));

    expect(left).toHaveLength(1);

    await runScheduledWork(runtime);

    await expect(
      db.select().from(item).where(eq(item.status, "open"))
    ).resolves.toHaveLength(0);
  });
});

describe("what one account can hold", () => {
  it("stops new asks when the inbox is full, and still updates those in it", async () => {
    const { runtime, db, mine, rows } = await setUp();
    const full = rows(mine, MAX_OPEN_ITEMS);
    await db.insert(item).values(full.slice(0, 500));
    await db.insert(item).values(full.slice(500));
    const api = sourceApi(runtime, mine);

    await expect(
      api.fileItems([ask("key-0"), ask("one-too-many")])
    ).rejects.toMatchObject({ code: "quota_exceeded" });
    await expect(api.fileItems([ask("key-0")])).resolves.toMatchObject([
      { outcome: "updated" },
    ]);
  });

  it("stops at the last source it may have", async () => {
    const { db } = await setUp();
    const more = Array.from({ length: MAX_SOURCES - 1 }, (_, index) => index);
    await mapSequentially(more, (index) =>
      createSource(db, "usr_1", `Source ${index}`)
    );

    await expect(createSource(db, "usr_1", "One more")).rejects.toMatchObject({
      code: "quota_exceeded",
    });
  });
});
