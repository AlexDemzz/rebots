import { ITEM_STATUSES } from "@rebots/db/inbox-types";
import { z } from "zod";

import { InboxError } from "./errors";
import { findBundledAsks, normalizeItem } from "./item-input";
import type { ItemInput } from "./item-input";
import {
  assertRoomFor,
  fileItem,
  listAnswers,
  listSourceItems,
  resolveItem,
  settledAt,
  withdrawItem,
} from "./items";
import type { SourceRow } from "./items";
import { notifyNewItems } from "./notify";
import { toPublicItem } from "./public";
import type { InboxRuntime } from "./runtime";
import { mapSequentially } from "./sequential";

export const listItemsQuerySchema = z.object({
  status: z
    .array(z.enum(ITEM_STATUSES))
    .optional()
    .describe("Only items in these statuses. All statuses when omitted."),
  bot: z.string().trim().min(1).optional().describe("Only this bot's items."),
  limit: z.number().int().min(1).max(200).default(50),
});

export const listAnswersQuerySchema = z.object({
  since: z
    .string()
    .regex(/^\d+$/u, "Pass the next_cursor from your previous call")
    .optional()
    .describe("next_cursor from your previous call. Omit on the first call."),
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
      inputs.map((input) => input.dedupe_key)
    );
    const results = await mapSequentially(inputs, (input) =>
      fileItem(runtime.db, caller, normalizeItem(input), runtime.now())
    );
    runtime.waitUntil(
      notifyNewItems(
        { db: runtime.db, fetch: runtime.fetch, baseUrl: runtime.baseUrl },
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
    const rows = await listAnswers(runtime.db, {
      sourceId: caller.id,
      since: new Date(Number(query.since ?? 0)),
      limit: query.limit,
      now: runtime.now(),
    });
    const last = rows.at(-1);
    const reached = last && settledAt(last);
    return {
      items: rows.map((row) => toPublicItem(row, runtime.baseUrl)),
      next_cursor: reached ? String(reached.getTime()) : (query.since ?? null),
    };
  },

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
