import { ITEM_STATUSES } from "@rebots/db/inbox-types";
import { z } from "zod";

import { instantAnswers } from "./agent-rules";
import { InboxError } from "./errors";
import { findBundledAsks, normalizeItem } from "./item-input";
import type { ItemInput } from "./item-input";
import {
  assertRoomFor,
  claimAnswers,
  countReady,
  countWaiting,
  fileItem,
  listSourceItems,
  listUnfinished,
  resolveItem,
  withdrawItem,
} from "./items";
import type { SourceRow } from "./items";
import { notifyNewItems } from "./notify";
import { toPublicItem } from "./public";
import type { InboxRuntime } from "./runtime";
import { mapSequentially } from "./sequential";
import { recordAnswersCheck, recordFiling } from "./sources";

export const listItemsQuerySchema = z.object({
  status: z
    .array(z.enum(ITEM_STATUSES))
    .optional()
    .describe("Only items in these statuses. All statuses when omitted."),
  bot: z.string().trim().min(1).optional().describe("Only this bot's items."),
  limit: z.number().int().min(1).max(200).default(50),
});

export const listAnswersQuerySchema = z.object({
  bot: z.string().trim().min(1).optional().describe("Only this bot's answers."),
  limit: z.number().int().min(1).max(200).default(50),
});

export const sourceApi = (runtime: InboxRuntime, caller: SourceRow) => ({
  fileItems: async (inputs: ItemInput[]) => {
    for (const [index, input] of inputs.entries()) {
      const problem = findBundledAsks(input);
      if (problem) {
        throw new InboxError("bundled_asks", problem.message, {
          hint: "One item = one ask. File several items in one call.",
          details: { index, path: problem.path },
        });
      }
    }

    await assertRoomFor(
      runtime.db,
      caller,
      inputs.map(({ bot, dedupe_key: dedupeKey }) => ({ bot, dedupeKey }))
    );
    const results = await mapSequentially(inputs, (input) =>
      fileItem(runtime.db, caller, normalizeItem(input), runtime.now())
    );
    if (results.some(({ outcome }) => outcome !== "already_answered")) {
      await recordFiling(runtime.db, caller.id, runtime.now());
    }
    runtime.waitUntil(
      notifyNewItems(
        runtime,
        caller.userId,
        caller.name,
        results
          .filter(
            ({ outcome }) => outcome === "created" || outcome === "reopened"
          )
          .map((result) => result.item)
      )
    );
    return results.map(({ outcome, item }) => ({
      outcome,
      item: toPublicItem(item, runtime.baseUrl),
    }));
  },

  listItems: async (query: z.infer<typeof listItemsQuerySchema>) => {
    const rows = await listSourceItems(runtime.db, caller.id, {
      statuses: query.status,
      bot: query.bot,
      limit: query.limit,
    });
    return rows.map((row) => toPublicItem(row, runtime.baseUrl));
  },

  listAnswers: async (query: z.infer<typeof listAnswersQuerySchema>) => {
    const now = runtime.now();
    await recordAnswersCheck(runtime.db, caller.id, now);
    const unfinished = await listUnfinished(runtime.db, caller.id, {
      ...query,
      now,
    });
    const items = await claimAnswers(runtime.db, caller, { ...query, now });
    return {
      items: items.map((row) => toPublicItem(row, runtime.baseUrl)),
      unfinished: unfinished.map((row) => toPublicItem(row, runtime.baseUrl)),
      waiting: await countWaiting(runtime.db, caller.id, { ...query, now }),
    };
  },

  /** The bots among these that have answers to pick up, and how many. */
  answersReady: async (bots: string[]) => {
    const counted = await mapSequentially([...new Set(bots)], async (bot) => ({
      bot,
      ready: await countReady(runtime.db, caller, { bot, now: runtime.now() }),
    }));
    return counted.filter(({ ready }) => ready > 0);
  },

  instantAnswers: () =>
    instantAnswers(runtime.baseUrl, `${runtime.baseUrl}/sources/${caller.id}`),

  resolveItem: async (itemId: string) =>
    toPublicItem(
      await resolveItem(runtime.db, caller.id, itemId, runtime.now()),
      runtime.baseUrl
    ),

  withdrawItem: async (itemId: string) =>
    toPublicItem(
      await withdrawItem(runtime.db, caller.id, itemId),
      runtime.baseUrl
    ),
});

export type SourceApi = ReturnType<typeof sourceApi>;
