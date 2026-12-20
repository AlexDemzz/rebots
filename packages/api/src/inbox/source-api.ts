import { ITEM_STATUSES } from "@openloops/db/inbox-types";
import { z } from "zod";

import { InboxError } from "./errors";
import { findBundledAsks, normalizeItem } from "./item-input";
import type { ItemInput } from "./item-input";
import {
  fileItem,
  listAnswers,
  listSourceItems,
  resolveItem,
  withdrawItem,
} from "./items";
import type { SourceRow } from "./items";
import { notifyNewItems } from "./notify";
import { toPublicItem } from "./public";
import type { InboxRuntime } from "./runtime";
import { mapSequentially } from "./sequential";

// What a connected source can do. REST and MCP are two doors to these.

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
    .optional()
    .describe("next_cursor from your previous call. Omit on the first call."),
  limit: z.number().int().min(1).max(200).default(50),
});

const parseCursor = (cursor: string | undefined): Date => {
  if (!cursor) {
    return new Date(0);
  }
  const asNumber = Number(cursor);
  const date = Number.isFinite(asNumber)
    ? new Date(asNumber)
    : new Date(cursor);
  if (Number.isNaN(date.getTime())) {
    throw new InboxError(
      "invalid_request",
      "since must be a next_cursor from a previous call or an ISO date"
    );
  }
  return date;
};

export const fileItems = async (
  runtime: InboxRuntime,
  owner: SourceRow,
  inputs: ItemInput[]
) => {
  for (const [index, input] of inputs.entries()) {
    const problem = findBundledAsks(input);
    if (problem) {
      throw new InboxError("bundled_asks", problem.message, {
        hint: "One item = one ask. File several items in one call.",
        details: { index, path: problem.path },
      });
    }
  }

  const results = await mapSequentially(inputs, (input) =>
    fileItem(runtime.db, owner, normalizeItem(input))
  );
  runtime.waitUntil(
    notifyNewItems(
      { db: runtime.db, fetch: runtime.fetch, baseUrl: runtime.baseUrl },
      owner.userId,
      owner.name,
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
};

export const listItems = async (
  runtime: InboxRuntime,
  owner: SourceRow,
  query: z.infer<typeof listItemsQuerySchema>
) => {
  const rows = await listSourceItems(runtime.db, owner.id, {
    statuses: query.status,
    bot: query.bot,
    limit: query.limit,
  });
  return rows.map((row) => toPublicItem(row, runtime.baseUrl));
};

export const answersSince = async (
  runtime: InboxRuntime,
  owner: SourceRow,
  query: z.infer<typeof listAnswersQuerySchema>
) => {
  const rows = await listAnswers(runtime.db, {
    sourceId: owner.id,
    since: parseCursor(query.since),
    limit: query.limit,
    now: runtime.now(),
  });
  const last = rows.at(-1);
  return {
    items: rows.map((row) => toPublicItem(row, runtime.baseUrl)),
    next_cursor: last?.answeredAt
      ? String(last.answeredAt.getTime())
      : (query.since ?? null),
  };
};

export const resolve = async (
  runtime: InboxRuntime,
  owner: SourceRow,
  itemId: string
) =>
  toPublicItem(
    await resolveItem(runtime.db, owner.id, itemId, runtime.now()),
    runtime.baseUrl
  );

export const withdraw = async (
  runtime: InboxRuntime,
  owner: SourceRow,
  itemId: string
) =>
  toPublicItem(
    await withdrawItem(runtime.db, owner.id, itemId),
    runtime.baseUrl
  );
