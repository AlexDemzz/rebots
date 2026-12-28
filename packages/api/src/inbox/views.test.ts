import { user } from "@rebots/db/schema/auth";
import { describe, expect, it } from "vitest";

import { itemInputSchema } from "./item-input";
import { snoozeItem } from "./items";
import { sourceApi } from "./source-api";
import { createSource } from "./sources";
import { createTestRuntime } from "./test-support";
import { countItems } from "./views";

const ask = (key: string) =>
  itemInputSchema.parse({ bot: "seo", dedupe_key: key, title: key });

describe("counting items", () => {
  it("adds up the sources and leaves other people's items out", async () => {
    const { runtime } = await createTestRuntime();
    const { db } = runtime;
    await db
      .insert(user)
      .values({ id: "usr_2", name: "Other", email: "other@example.test" });
    const openBot = await createSource(db, "usr_1", "OpenBot");
    const muse = await createSource(db, "usr_1", "Muse");
    const foreign = await createSource(db, "usr_2", "OpenBot");
    const [first] = await sourceApi(runtime, openBot).fileItems([
      ask("a"),
      ask("b"),
    ]);
    await sourceApi(runtime, muse).fileItems([ask("c")]);
    await sourceApi(runtime, foreign).fileItems([ask("d")]);
    const now = runtime.now();
    await snoozeItem(db, {
      userId: "usr_1",
      itemId: first?.item.id ?? "",
      until: new Date(now.getTime() + 3_600_000),
      now,
    });

    const none = { needs: 0, updates: 0, snoozed: 0, waiting: 0, done: 0 };

    await expect(countItems(db, "usr_1", now)).resolves.toStrictEqual({
      ...none,
      needs: 2,
      snoozed: 1,
      bySource: {
        [openBot.id]: { ...none, needs: 1, snoozed: 1 },
        [muse.id]: { ...none, needs: 1 },
      },
    });
  });
});
