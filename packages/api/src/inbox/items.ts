import type { InboxDatabase } from "@rebots/db";
import type {
  DeliveryState,
  ItemAction,
  ItemAnswer,
} from "@rebots/db/inbox-types";
import { delivery, item, source } from "@rebots/db/schema/inbox";
import {
  and,
  asc,
  count,
  countDistinct,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  lte,
  ne,
  notExists,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";

import { newId, toBase64 } from "./crypto";
import { InboxError } from "./errors";
import { inTurn } from "./in-turn";
import type { NormalizedItem, UpdateInput } from "./item-input";
import { answerEvent, eventBody, expiredEvent } from "./public";
import type { InboxEvent, ItemRow } from "./public";
import { UNDO_WINDOW_MS } from "./retry";
import { mapSequentially } from "./sequential";
import { latestSnooze } from "./snooze";

export type SourceRow = typeof source.$inferSelect;

export type FileOutcome =
  | "created"
  | "updated"
  | "reopened"
  | "already_answered";

const ANSWERED_STATUSES = ["answered", "delivered", "resolved"] as const;
const OPEN_STATUSES = ["open", "snoozed"] as const;
/** Closed without an answer: filing the ask again opens it again. */
const REOPENABLE_STATUSES = ["expired", "withdrawn"] as const;
export const MAX_OPEN_ITEMS = 1000;
const UNSENT_STATES: DeliveryState[] = [
  "failed",
  "not_sent",
  "awaiting_pickup",
];

const HOUR_MS = 60 * 60_000;
const UNFINISHED_AFTER_MS = HOUR_MS;
const PICKUP_MEMORY_MS = 7 * 24 * HOUR_MS;
const CHECKED_FOR_MS = 3 * 24 * HOUR_MS;

export const RESERVED_ACTIONS = {
  dismissed: "Dismissed",
  handled_elsewhere: "Done in the platform",
} as const;

/** The one button of an update. It closes it, and its bot isn't told. */
export const GOT_IT: ItemAction = {
  id: "read",
  label: "Got it",
  style: "primary",
};

const CLOSING_ACTIONS = new Set<string>(Object.keys(RESERVED_ACTIONS));

/** A later run may not write its bot name with the same capitals. */
const inScope = (sourceId: string, bot: string | undefined) =>
  and(
    eq(item.sourceId, sourceId),
    bot ? sql`lower(${item.bot}) = lower(${bot})` : undefined
  );

const isReopenable = (status: string) =>
  (REOPENABLE_STATUSES as readonly string[]).includes(status);

const cancelDeliveries = (db: InboxDatabase, itemId: string) =>
  db
    .update(delivery)
    .set({ status: "cancelled", nextAttemptAt: null })
    .where(and(eq(delivery.itemId, itemId), eq(delivery.status, "pending")));

const isOpen = (status: string) =>
  (OPEN_STATUSES as readonly string[]).includes(status);

const contentFields = (input: NormalizedItem) => ({
  bot: input.bot,
  title: input.title,
  body: input.body,
  blocks: input.blocks,
  actions: input.actions,
  allowText: input.allowText,
  defaultAction: input.defaultAction,
  expiresAt: input.expiresAt,
  openUrl: input.openUrl,
  context: input.context,
});

// What the owner reads and answers. The deadline and the context are left out: a bot may
// renew them each time it asks again, and they don't change what an answer means.
const READ_FIELDS = [
  "bot",
  "title",
  "body",
  "blocks",
  "actions",
  "openUrl",
] as const;

/** Identifies what an item says. Unlike updatedAt, it stays the same when the item is only seen or snoozed. */
export const contentVersion = async (
  row: Pick<ItemRow, (typeof READ_FIELDS)[number]>
): Promise<string> => {
  const content = JSON.stringify(READ_FIELDS.map((field) => row[field]));
  return toBase64(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(content))
  );
};

/** True of the row while it still says what it said when it was read. */
const saysTheSame = (row: ItemRow) =>
  and(
    ...READ_FIELDS.map(
      (field) => sql`${item[field]} is ${sql.param(row[field], item[field])}`
    )
  );

const contentChanged = () =>
  new InboxError(
    "content_changed",
    "The bot changed this ask while you were reading it. Check it, then answer again."
  );

/** Bots of one source pick their keys without knowing each other's, so a key belongs to its bot. */
const findByDedupeKey = async (
  db: InboxDatabase,
  sourceId: string,
  { bot, dedupeKey }: Pick<NormalizedItem, "bot" | "dedupeKey">
) => {
  const [row] = await db
    .select()
    .from(item)
    .where(
      and(
        eq(item.sourceId, sourceId),
        eq(item.dedupeKey, dedupeKey),
        isNull(item.series),
        sql`lower(${item.bot}) = lower(${bot})`
      )
    )
    .limit(1);
  return row;
};

/** Brings a snoozed ask back sooner when its bot moves the deadline closer. The minimum of null is null. */
const wakeBefore = (expiresAt: Date | null, now: Date) => {
  if (!expiresAt) {
    return {};
  }
  const latest = latestSnooze(expiresAt, now) ?? now;
  return {
    snoozedUntil: sql<Date>`min(${item.snoozedUntil}, ${latest.getTime()})`,
  };
};

export const fileItem = async (
  db: InboxDatabase,
  owner: Pick<SourceRow, "id" | "userId">,
  input: NormalizedItem,
  now: Date
): Promise<{ outcome: FileOutcome; item: ItemRow }> => {
  const existing = await findByDedupeKey(db, owner.id, input);

  if (!existing) {
    const [created] = await db
      .insert(item)
      .values({
        id: newId("itm"),
        userId: owner.userId,
        sourceId: owner.id,
        dedupeKey: input.dedupeKey,
        ...contentFields(input),
      })
      .onConflictDoNothing()
      .returning();
    if (created) {
      return { outcome: "created", item: created };
    }
    const raced = await findByDedupeKey(db, owner.id, input);
    if (!raced) {
      throw new InboxError("conflict", "Could not file the item, try again");
    }
    return { outcome: "updated", item: raced };
  }

  if ((ANSWERED_STATUSES as readonly string[]).includes(existing.status)) {
    return { outcome: "already_answered", item: existing };
  }

  if (isOpen(existing.status)) {
    const [updated] = await db
      .update(item)
      .set({ ...contentFields(input), ...wakeBefore(input.expiresAt, now) })
      .where(
        and(eq(item.id, existing.id), inArray(item.status, [...OPEN_STATUSES]))
      )
      .returning();
    // Settled since it was read above: start over from what it is now.
    return updated
      ? { outcome: "updated", item: updated }
      : fileItem(db, owner, input, now);
  }

  const [reopened] = await db
    .update(item)
    .set({
      ...contentFields(input),
      status: "open",
      answer: null,
      answeredAt: null,
      deliveryState: null,
      pickedUpAt: null,
      resolvedAt: null,
      seenAt: null,
      snoozedUntil: null,
    })
    .where(eq(item.id, existing.id))
    .returning();
  return { outcome: "reopened", item: reopened ?? existing };
};

/** The row of a series that its next edition takes: read or not, but not one the owner replied to. */
const currentEdition = async (
  db: InboxDatabase,
  sourceId: string,
  { bot, series }: { bot: string; series: string | null }
) => {
  if (!series) {
    return;
  }
  const [row] = await db
    .select()
    .from(item)
    .where(
      and(
        eq(item.sourceId, sourceId),
        eq(item.series, series),
        sql`lower(${item.bot}) = lower(${bot})`,
        isNull(item.answer)
      )
    )
    .limit(1);
  return row;
};

const assertRoomForUpdate = async (db: InboxDatabase, userId: string) => {
  const open = await countWhere(
    db,
    eq(item.userId, userId),
    eq(item.status, "open"),
    isNotNull(item.series)
  );
  if (open >= MAX_OPEN_ITEMS) {
    throw new InboxError(
      "quota_exceeded",
      `The owner's inbox holds ${MAX_OPEN_ITEMS} unread updates at most`,
      {
        hint: "Keep the same series each time: a new edition takes the place of the last.",
      }
    );
  }
};

/** Puts an update in the owner's inbox. An edition of the same series that they haven't replied to makes way for it. */
export const postUpdate = async (
  db: InboxDatabase,
  owner: Pick<SourceRow, "id" | "userId">,
  input: UpdateInput,
  now: Date
): Promise<ItemRow> => {
  const content = {
    bot: input.bot,
    title: input.title,
    body: input.body,
    blocks: input.blocks.length > 0 ? input.blocks : null,
    openUrl: input.open_url ?? null,
  };
  const last = await currentEdition(db, owner.id, input);
  if (!last) {
    await assertRoomForUpdate(db, owner.userId);
    const id = newId("itm");
    const [created] = await db
      .insert(item)
      .values({
        id,
        userId: owner.userId,
        sourceId: owner.id,
        dedupeKey: id,
        series: input.series,
        actions: [GOT_IT],
        createdAt: now,
        ...content,
      })
      .onConflictDoNothing()
      .returning();
    // Without a row, another run has just posted the first edition: this one takes its place.
    return created ?? postUpdate(db, owner, input, now);
  }
  // Sent twice, it is still the same news: what the owner has seen of it stands.
  const isSame =
    last.status === "open" &&
    (await contentVersion(last)) ===
      (await contentVersion({ ...last, ...content }));
  if (isSame) {
    return last;
  }
  const [updated] = await db
    .update(item)
    .set({
      ...content,
      status: "open",
      answeredAt: null,
      resolvedAt: null,
      seenAt: null,
      createdAt: now,
    })
    .where(and(eq(item.id, last.id), isNull(item.answer)))
    .returning();
  // The owner has just replied to it: that edition stays, and this one gets its own row.
  return updated ?? postUpdate(db, owner, input, now);
};

/** Refuses a call that would leave the owner with more open asks than an inbox holds. Nothing of it is filed then. */
export const assertRoomFor = async (
  db: InboxDatabase,
  owner: Pick<SourceRow, "id" | "userId">,
  asks: Pick<ItemRow, "bot" | "dedupeKey">[]
) => {
  const [open] = await db
    .select({ value: count() })
    .from(item)
    .where(
      and(
        eq(item.userId, owner.userId),
        inArray(item.status, [...OPEN_STATUSES]),
        isNull(item.series)
      )
    );
  const known = await db
    .select({ bot: item.bot, dedupeKey: item.dedupeKey })
    .from(item)
    .where(
      and(
        eq(item.sourceId, owner.id),
        inArray(
          item.dedupeKey,
          asks.map((ask) => ask.dedupeKey)
        ),
        // Named by what it leaves out, so that SQLite looks the keys up instead of reading every status.
        notInArray(item.status, [...REOPENABLE_STATUSES])
      )
    );
  const identity = (ask: (typeof asks)[number]) =>
    JSON.stringify([ask.bot.toLowerCase(), ask.dedupeKey]);
  const filed = new Set(known.map(identity));
  const added = new Set(asks.map(identity).filter((ask) => !filed.has(ask)))
    .size;
  if (added > 0 && (open?.value ?? 0) + added > MAX_OPEN_ITEMS) {
    throw new InboxError(
      "quota_exceeded",
      `The owner's inbox holds ${MAX_OPEN_ITEMS} open asks at most`,
      { hint: "Withdraw the asks that no longer matter, then file again." }
    );
  }
};

export const enqueueEvent = async (
  db: InboxDatabase,
  input: {
    userId: string;
    sourceId: string;
    itemId: string | null;
    event: InboxEvent;
    notBefore: Date;
  }
): Promise<string> => {
  const id = newId("msg");
  await db.insert(delivery).values({
    id,
    userId: input.userId,
    sourceId: input.sourceId,
    itemId: input.itemId,
    eventType: input.event.type,
    payload: eventBody(id, input.event),
    nextAttemptAt: input.notBefore,
  });
  return id;
};

const loadSource = async (db: InboxDatabase, sourceId: string) => {
  const [row] = await db
    .select()
    .from(source)
    .where(eq(source.id, sourceId))
    .limit(1);
  return row;
};

export const canSendReplies = (row: SourceRow | undefined): row is SourceRow =>
  Boolean(row?.replyUrl) && !row?.replyDisabledAt;

const routeFor = (row: SourceRow | undefined): DeliveryState => {
  if (!row?.replyUrl) {
    return "awaiting_pickup";
  }
  return row.replyDisabledAt ? "not_sent" : "sending";
};

const loadOwnedItem = async (
  db: InboxDatabase,
  userId: string,
  itemId: string
) => {
  const [row] = await db
    .select()
    .from(item)
    .where(and(eq(item.id, itemId), eq(item.userId, userId)))
    .limit(1);
  if (!row) {
    throw new InboxError("not_found", "Item not found");
  }
  return row;
};

const resolveLabel = (row: ItemRow, action: string | null) => {
  if (!action) {
    return { known: true, label: null };
  }
  const declared = row.actions.find((entry) => entry.id === action);
  if (declared) {
    return { known: true, label: declared.label };
  }
  if (action in RESERVED_ACTIONS) {
    return {
      known: true,
      label: RESERVED_ACTIONS[action as keyof typeof RESERVED_ACTIONS],
    };
  }
  return { known: false, label: null };
};

const validateAnswer = (
  row: ItemRow,
  action: string | null,
  text: string | null
) => {
  const { known, label } = resolveLabel(row, action);
  if (!known) {
    throw new InboxError("invalid_request", `Unknown action "${action}"`);
  }
  if (!(action || text)) {
    throw new InboxError("invalid_request", "Pick an action or write a reply");
  }
  if (text && !action && !row.allowText) {
    throw new InboxError(
      "invalid_request",
      "This bot only accepts its listed actions"
    );
  }
  return label;
};

/** Closes an update the owner has read. It keeps no answer, so nothing is sent and its next edition takes its row. */
const readUpdate = async (db: InboxDatabase, row: ItemRow, now: Date) => {
  const [read] = await db
    .update(item)
    .set({ status: "resolved", answeredAt: now, resolvedAt: now })
    .where(and(eq(item.id, row.id), eq(item.status, "open"), saysTheSame(row)))
    .returning();
  if (!read) {
    throw contentChanged();
  }
  return read;
};

export const answerItem = async (
  db: InboxDatabase,
  input: {
    userId: string;
    itemId: string;
    action: string | null;
    text: string | null;
    by: ItemAnswer["by"];
    /** The contentVersion the owner was shown. */
    version?: string;
    baseUrl: string;
    now: Date;
  }
): Promise<{ item: ItemRow; deliveryId: string | null }> => {
  const row = await loadOwnedItem(db, input.userId, input.itemId);
  if (!isOpen(row.status)) {
    throw new InboxError(
      "not_answerable",
      "This ask is already closed, maybe by its deadline or by your answer in chat"
    );
  }

  if (input.version && input.version !== (await contentVersion(row))) {
    throw contentChanged();
  }

  const text = input.text?.trim() || null;
  if (row.series && !text) {
    return { item: await readUpdate(db, row, input.now), deliveryId: null };
  }
  const answer: ItemAnswer = {
    action: input.action,
    actionLabel: validateAnswer(row, input.action, text),
    text,
    by: input.by,
  };

  const owner = await loadSource(db, row.sourceId);
  const [answered] = await db
    .update(item)
    .set({
      status: "answered",
      answer,
      answeredAt: input.now,
      deliveryState: routeFor(owner),
      snoozedUntil: null,
    })
    .where(
      and(
        eq(item.id, row.id),
        inArray(item.status, [...OPEN_STATUSES]),
        saysTheSame(row)
      )
    )
    .returning();
  if (!answered) {
    const current = await loadOwnedItem(db, input.userId, input.itemId);
    if (isOpen(current.status)) {
      throw contentChanged();
    }
    throw new InboxError(
      "not_answerable",
      "This ask is already closed, maybe by its deadline or by your answer in chat"
    );
  }
  if (!canSendReplies(owner)) {
    return { item: answered, deliveryId: null };
  }

  const delay = input.by === "owner" ? UNDO_WINDOW_MS : 0;
  const deliveryId = await enqueueEvent(db, {
    userId: answered.userId,
    sourceId: answered.sourceId,
    itemId: answered.id,
    event: answerEvent(answered, input.baseUrl, input.now),
    notBefore: new Date(input.now.getTime() + delay),
  });
  return { item: answered, deliveryId };
};

export const undoAnswer = async (
  db: InboxDatabase,
  input: { userId: string; itemId: string; now: Date }
): Promise<ItemRow> => {
  const row = await loadOwnedItem(db, input.userId, input.itemId);
  const answeredAt = row.answeredAt?.getTime() ?? 0;
  const stillInWindow = input.now.getTime() - answeredAt < UNDO_WINDOW_MS;
  const isReadUpdate =
    row.series !== null && row.status === "resolved" && !row.answer;
  if (!(row.status === "answered" || isReadUpdate) || !stillInWindow) {
    throw new InboxError(
      "not_answerable",
      "Too late to undo: the answer has left"
    );
  }
  const [attempted] = await db
    .select({ id: delivery.id })
    .from(delivery)
    .where(and(eq(delivery.itemId, row.id), gt(delivery.attempts, 0)))
    .limit(1);
  if (attempted) {
    throw new InboxError(
      "not_answerable",
      "Too late to undo: the answer has left"
    );
  }
  const newer = alias(item, "newer");
  const [reopened] = await db
    .update(item)
    .set({
      status: "open",
      answer: null,
      answeredAt: null,
      resolvedAt: null,
      deliveryState: null,
    })
    .where(
      and(
        eq(item.id, row.id),
        // Undone in one statement: an edition posted meanwhile has taken the place of this one.
        notExists(
          db
            .select({ id: newer.id })
            .from(newer)
            .where(
              and(
                ne(newer.id, row.id),
                eq(newer.sourceId, row.sourceId),
                eq(newer.series, item.series),
                sql`lower(${newer.bot}) = lower(${item.bot})`,
                isNull(newer.answer)
              )
            )
        )
      )
    )
    .returning();
  if (!reopened) {
    throw new InboxError(
      "not_answerable",
      "Too late to undo: a newer edition has arrived"
    );
  }
  await cancelDeliveries(db, row.id);
  return reopened;
};

export const closeItem = async (
  db: InboxDatabase,
  input: { userId: string; itemId: string; now: Date }
): Promise<ItemRow> => {
  const row = await loadOwnedItem(db, input.userId, input.itemId);
  if (row.status !== "answered" && row.status !== "delivered") {
    throw new InboxError("not_answerable", "Only answered items can be closed");
  }
  await cancelDeliveries(db, row.id);
  const [closed] = await db
    .update(item)
    .set({ status: "resolved", resolvedAt: input.now })
    .where(eq(item.id, row.id))
    .returning();
  return closed ?? row;
};

const notAnswerable = () =>
  new InboxError(
    "not_answerable",
    "This ask is already closed, maybe by its deadline or by your answer in chat"
  );

/** Puts an ask off until a time, or brings it back with null. It always returns in time to be answered. */
export const snoozeItem = async (
  db: InboxDatabase,
  input: { userId: string; itemId: string; until: Date | null; now: Date }
): Promise<ItemRow> => {
  const row = await loadOwnedItem(db, input.userId, input.itemId);
  if (!isOpen(row.status)) {
    throw notAnswerable();
  }
  if (row.series) {
    throw new InboxError(
      "invalid_request",
      "An update can't be snoozed: it stays in the inbox until it is read"
    );
  }
  let { until } = input;
  if (until && row.expiresAt) {
    const latest = latestSnooze(row.expiresAt, input.now);
    if (!latest) {
      throw new InboxError(
        "invalid_request",
        "Its deadline is too close to snooze it"
      );
    }
    until = until > latest ? latest : until;
  }
  const [updated] = await db
    .update(item)
    .set(
      // Undoing a second snooze can ask for a time that has passed.
      until && until > input.now
        ? { status: "snoozed", snoozedUntil: until }
        : { status: "open", snoozedUntil: null }
    )
    .where(and(eq(item.id, row.id), inArray(item.status, [...OPEN_STATUSES])))
    .returning();
  // Settled by its deadline since it was read above.
  if (!updated) {
    throw notAnswerable();
  }
  return updated;
};

export const markSeen = async (
  db: InboxDatabase,
  userId: string,
  itemId: string,
  now: Date
) => {
  await db
    .update(item)
    .set({ seenAt: now })
    .where(and(eq(item.id, itemId), eq(item.userId, userId)));
};

const loadSourceItem = async (
  db: InboxDatabase,
  sourceId: string,
  itemId: string
) => {
  const [row] = await db
    .select()
    .from(item)
    .where(and(eq(item.id, itemId), eq(item.sourceId, sourceId)))
    .limit(1);
  if (!row) {
    throw new InboxError("not_found", "Item not found for this source");
  }
  return row;
};

export const getSourceItem = (
  db: InboxDatabase,
  sourceId: string,
  itemId: string
) => loadSourceItem(db, sourceId, itemId);

export const resolveItem = async (
  db: InboxDatabase,
  sourceId: string,
  itemId: string,
  now: Date
): Promise<ItemRow> => {
  const row = await loadSourceItem(db, sourceId, itemId);
  // An expired ask stays expired: resolved, it could not be asked again.
  if (row.status === "resolved" || isReopenable(row.status)) {
    return row;
  }
  // Only the owner says that they have read an update.
  if (row.series && row.status === "open") {
    return row;
  }
  const [resolved] = await db
    .update(item)
    .set({ status: "resolved", resolvedAt: now, snoozedUntil: null })
    .where(eq(item.id, itemId))
    .returning();
  return resolved ?? row;
};

export const withdrawItem = async (
  db: InboxDatabase,
  sourceId: string,
  itemId: string
): Promise<ItemRow> => {
  const row = await loadSourceItem(db, sourceId, itemId);
  if (row.status === "resolved" || row.status === "withdrawn") {
    return row;
  }
  await cancelDeliveries(db, itemId);
  const [withdrawn] = await db
    .update(item)
    .set({ status: "withdrawn", snoozedUntil: null })
    .where(eq(item.id, itemId))
    .returning();
  return withdrawn ?? row;
};

export const listSourceItems = (
  db: InboxDatabase,
  sourceId: string,
  filters: { statuses?: string[]; bot?: string; limit: number }
) => {
  const conditions = [eq(item.sourceId, sourceId), isNull(item.series)];
  if (filters.statuses?.length) {
    conditions.push(
      inArray(item.status, filters.statuses as ItemRow["status"][])
    );
  }
  if (filters.bot) {
    conditions.push(eq(item.bot, filters.bot));
  }
  return db
    .select()
    .from(item)
    .where(and(...conditions))
    .orderBy(asc(item.createdAt))
    .limit(filters.limit);
};

export const statusAfterArrival = (row: Pick<ItemRow, "answer">) =>
  row.answer?.action && CLOSING_ACTIONS.has(row.answer.action)
    ? ("resolved" as const)
    : ("delivered" as const);

interface PickupQuery {
  bot?: string;
  limit: number;
  now: Date;
}

const expiredLately = (now: Date) =>
  and(
    eq(item.status, "expired"),
    gt(item.resolvedAt, new Date(now.getTime() - PICKUP_MEMORY_MS))
  );

/**
 * What the bot has to hear about and nobody has picked up: the owner's answers, the defaults and
 * the asks that expired. What is on its way to a working webhook is left to it.
 */
const unclaimed = (db: InboxDatabase, owner: SourceRow, now: Date) => {
  const hasWebhook = canSendReplies(owner);
  const answered = and(
    eq(item.status, "answered"),
    lte(item.answeredAt, new Date(now.getTime() - UNDO_WINDOW_MS)),
    hasWebhook ? inArray(item.deliveryState, UNSENT_STATES) : undefined
  );
  const expired = and(
    expiredLately(now),
    hasWebhook
      ? notExists(
          db
            .select({ id: delivery.id })
            .from(delivery)
            .where(
              and(eq(delivery.itemId, item.id), eq(delivery.status, "pending"))
            )
        )
      : undefined
  );
  return and(
    // Says the statuses again for the index: SQLite can't use it through the OR below.
    inArray(item.status, ["answered", "expired"]),
    isNull(item.pickedUpAt),
    or(answered, expired)
  );
};

/** Handed out a while ago and never resolved: the run that took it may have died. */
const unfinished = (now: Date) =>
  and(
    eq(item.status, "delivered"),
    lte(item.pickedUpAt, new Date(now.getTime() - UNFINISHED_AFTER_MS)),
    gt(item.pickedUpAt, new Date(now.getTime() - PICKUP_MEMORY_MS))
  );

/** Hands each answer out once, even to two runs at the same time. */
export const claimAnswers = async (
  db: InboxDatabase,
  owner: SourceRow,
  input: PickupQuery
) => {
  const rows = await db
    .select()
    .from(item)
    .where(and(inScope(owner.id, input.bot), unclaimed(db, owner, input.now)))
    .orderBy(sql`coalesce(${item.answeredAt}, ${item.resolvedAt})`)
    .limit(input.limit);

  const claimed = await mapSequentially(rows, async (row) => {
    const status = row.answer ? statusAfterArrival(row) : row.status;
    const [taken] = await db
      .update(item)
      .set({
        status,
        pickedUpAt: input.now,
        ...(row.answer && {
          deliveryState: "picked_up" as const,
          resolvedAt: status === "resolved" ? input.now : null,
        }),
      })
      .where(
        and(
          eq(item.id, row.id),
          eq(item.status, row.status),
          isNull(item.pickedUpAt)
        )
      )
      .returning();
    if (taken) {
      // A webhook that is saved again must not send what the bot already has.
      await cancelDeliveries(db, taken.id);
    }
    return taken ?? [];
  });
  return claimed.flat();
};

export const listUnfinished = (
  db: InboxDatabase,
  sourceId: string,
  input: PickupQuery
) =>
  db
    .select()
    .from(item)
    .where(and(inScope(sourceId, input.bot), unfinished(input.now)))
    .orderBy(asc(item.pickedUpAt))
    .limit(input.limit);

const countWhere = async (
  db: InboxDatabase,
  ...conditions: (SQL | undefined)[]
) => {
  const [row] = await db
    .select({ value: count() })
    .from(item)
    .where(and(...conditions));
  return row?.value ?? 0;
};

/** The names asks were ever filed under in a source, whatever their case. */
export const countNames = async (db: InboxDatabase, sourceId: string) => {
  const [row] = await db
    .select({ value: countDistinct(sql`lower(${item.bot})`) })
    .from(item)
    .where(eq(item.sourceId, sourceId));
  return row?.value ?? 0;
};

/** The answers a call to list_answers would return for this bot now. An ask that expired without one can wait for it. */
export const countReady = async (
  db: InboxDatabase,
  owner: SourceRow,
  input: Omit<PickupQuery, "limit">
) =>
  (await countWhere(
    db,
    inScope(owner.id, input.bot),
    eq(item.status, "answered"),
    unclaimed(db, owner, input.now)
  )) +
  (await countWhere(db, inScope(owner.id, input.bot), unfinished(input.now)));

/** What nobody has picked up yet, and the open asks that changed lately. */
const worthACheck = (now: Date) =>
  and(
    isNull(item.pickedUpAt),
    inArray(item.status, [...OPEN_STATUSES, "answered", "expired"]),
    or(
      eq(item.status, "answered"),
      expiredLately(now),
      and(
        inArray(item.status, [...OPEN_STATUSES]),
        isNull(item.series),
        gt(item.updatedAt, new Date(now.getTime() - CHECKED_FOR_MS))
      )
    )
  );

/**
 * Asks worth another check. Each one costs a run of the bot, so an ask left alone stops counting,
 * and so does what a working webhook brings.
 */
export const countWaiting = (
  db: InboxDatabase,
  owner: SourceRow,
  input: Omit<PickupQuery, "limit">
) =>
  countWhere(
    db,
    inScope(owner.id, input.bot),
    canSendReplies(owner)
      ? unclaimed(db, owner, input.now)
      : worthACheck(input.now)
  );

export const requeueUnsent = async (
  db: InboxDatabase,
  input: { sourceId: string; baseUrl: string; now: Date }
): Promise<number> => {
  const owner = await loadSource(db, input.sourceId);
  if (!canSendReplies(owner)) {
    return 0;
  }
  const stranded = await db
    .select()
    .from(item)
    .where(
      and(
        eq(item.sourceId, input.sourceId),
        eq(item.status, "answered"),
        inArray(item.deliveryState, UNSENT_STATES)
      )
    );
  await mapSequentially(stranded, async (row) => {
    await cancelDeliveries(db, row.id);
    await enqueueEvent(db, {
      userId: row.userId,
      sourceId: row.sourceId,
      itemId: row.id,
      event: answerEvent(row, input.baseUrl, input.now),
      notBefore: input.now,
    });
    await db
      .update(item)
      .set({ deliveryState: "sending" })
      .where(eq(item.id, row.id));
  });
  return stranded.length;
};

export type SettleOutcome =
  | { kind: "answered"; item: ItemRow }
  | { kind: "expired"; item: ItemRow }
  | { kind: "skipped" };

const settleDueItem = async (
  db: InboxDatabase,
  row: ItemRow,
  baseUrl: string,
  now: Date
): Promise<SettleOutcome> => {
  if (row.defaultAction) {
    try {
      const result = await answerItem(db, {
        userId: row.userId,
        itemId: row.id,
        action: row.defaultAction,
        text: null,
        by: "default",
        baseUrl,
        now,
      });
      return { kind: "answered", item: result.item };
    } catch (error) {
      if (!(error instanceof InboxError)) {
        throw error;
      }
      return { kind: "skipped" };
    }
  }

  const [updated] = await db
    .update(item)
    .set({ status: "expired", resolvedAt: now, snoozedUntil: null })
    .where(and(eq(item.id, row.id), inArray(item.status, [...OPEN_STATUSES])))
    .returning();
  if (!updated) {
    return { kind: "skipped" };
  }
  const owner = await loadSource(db, row.sourceId);
  if (canSendReplies(owner)) {
    await enqueueEvent(db, {
      userId: row.userId,
      sourceId: row.sourceId,
      itemId: row.id,
      event: expiredEvent(updated, baseUrl, now),
      notBefore: now,
    });
  }
  return { kind: "expired", item: updated };
};

export const expireDueItems = async (
  db: InboxDatabase,
  baseUrl: string,
  now: Date,
  limit = 100
) => {
  const waiting = db
    .select({ id: item.id, turn: inTurn(item.userId, item.expiresAt) })
    .from(item)
    .where(
      and(
        inArray(item.status, [...OPEN_STATUSES]),
        isNotNull(item.expiresAt),
        lte(item.expiresAt, now)
      )
    )
    .as("waiting");
  const due = await db
    .select({ row: item })
    .from(waiting)
    .innerJoin(item, eq(item.id, waiting.id))
    .orderBy(asc(waiting.turn), asc(item.expiresAt))
    .limit(limit);

  return mapSequentially(due, async ({ row }): Promise<SettleOutcome> => {
    try {
      return await settleDueItem(db, row, baseUrl, now);
    } catch (error) {
      // One ask that can't be settled must not hold back the others.
      console.error(`Unable to settle ${row.id}`, error);
      return { kind: "skipped" };
    }
  });
};

export const wakeSnoozedItems = (db: InboxDatabase, now: Date, limit = 100) => {
  const waiting = db
    .select({ id: item.id, turn: inTurn(item.userId, item.snoozedUntil) })
    .from(item)
    .where(and(eq(item.status, "snoozed"), lte(item.snoozedUntil, now)))
    .as("waiting");
  return db
    .update(item)
    .set({ status: "open", snoozedUntil: null, seenAt: null })
    .where(
      inArray(
        item.id,
        db
          .select({ id: waiting.id })
          .from(waiting)
          .orderBy(asc(waiting.turn))
          .limit(limit)
      )
    )
    .returning();
};
