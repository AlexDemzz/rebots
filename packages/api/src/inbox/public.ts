import type { ItemAnswer } from "@rebots/db/inbox-types";
import type { item } from "@rebots/db/schema/inbox";

export type ItemRow = typeof item.$inferSelect;

const iso = (value: Date | null) => (value ? value.toISOString() : null);

export const itemUrl = (baseUrl: string, id: string): string =>
  new URL(`/inbox?item=${encodeURIComponent(id)}`, baseUrl).toString();

export const publicAnswer = (answer: ItemAnswer | null) => {
  if (!answer) {
    return null;
  }
  return {
    action: answer.action,
    action_label: answer.actionLabel,
    text: answer.text,
    by: answer.by,
  };
};

export const toPublicItem = (row: ItemRow, baseUrl: string) => ({
  id: row.id,
  /** Null on an update: an ask filed with its key would take its place. */
  dedupe_key: row.series ? null : row.dedupeKey,
  /** Names an update. Null on an ask. */
  series: row.series,
  bot: row.bot,
  title: row.title,
  body: row.body,
  blocks: row.blocks ?? [],
  actions: row.series ? [] : row.actions,
  allow_text: row.allowText,
  default_action: row.defaultAction,
  expires_at: iso(row.expiresAt),
  open_url: row.openUrl,
  context: row.context ?? null,
  status: row.status,
  answer: publicAnswer(row.answer ?? null),
  answered_at: iso(row.answeredAt),
  resolved_at: iso(row.resolvedAt),
  created_at: iso(row.createdAt),
  updated_at: iso(row.updatedAt),
  url: itemUrl(baseUrl, row.id),
});

export type PublicItem = ReturnType<typeof toPublicItem>;

export interface InboxEvent {
  type:
    | "inbox.item.answered"
    | "inbox.item.expired"
    | "inbox.item.withdrawn"
    | "inbox.test";
  occurredAt: string;
  data: unknown;
}

/** The id is in the body too: a routine that a webhook starts often sees nothing of the headers. */
export const eventBody = (eventId: string, event: InboxEvent) =>
  JSON.stringify({ eventId, ...event });

export const answerEvent = (
  row: ItemRow,
  baseUrl: string,
  now: Date
): InboxEvent => ({
  type: "inbox.item.answered",
  occurredAt: now.toISOString(),
  data: {
    item_id: row.id,
    dedupe_key: row.series ? null : row.dedupeKey,
    series: row.series,
    bot: row.bot,
    title: row.title,
    answer: publicAnswer(row.answer ?? null),
    context: row.context ?? null,
    item: toPublicItem(row, baseUrl),
  },
});

export const expiredEvent = (
  row: ItemRow,
  baseUrl: string,
  now: Date
): InboxEvent => ({
  type: "inbox.item.expired",
  occurredAt: now.toISOString(),
  data: {
    item_id: row.id,
    dedupe_key: row.dedupeKey,
    bot: row.bot,
    title: row.title,
    context: row.context ?? null,
    item: toPublicItem(row, baseUrl),
  },
});

export const testEvent = (sourceName: string, now: Date): InboxEvent => ({
  type: "inbox.test",
  occurredAt: now.toISOString(),
  data: {
    message: `Test event from Re:bots for "${sourceName}". If you can read this, answers will reach you here.`,
  },
});
