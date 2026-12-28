import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

import {
  DELIVERY_STATES,
  DELIVERY_STATUSES,
  DEVICE_PLATFORMS,
  ITEM_STATUSES,
  REPLY_AUTH_FORMATS,
  SOURCE_LOGOS,
} from "../inbox-types";
import type { ItemAction, ItemAnswer, ItemBlock } from "../inbox-types";
import { user } from "./auth";

const nowMs = sql`(cast(unixepoch('subsecond') * 1000 as integer))`;

const timestamp = (name: string) => integer(name, { mode: "timestamp_ms" });

const createdAt = () => timestamp("created_at").default(nowMs).notNull();

const updatedAt = () =>
  timestamp("updated_at")
    .default(nowMs)
    .$onUpdate(() => new Date())
    .notNull();

export const source = sqliteTable(
  "source",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    logo: text("logo", { enum: SOURCE_LOGOS }),
    replyUrl: text("reply_url"),
    replyAuth: text("reply_auth", { enum: REPLY_AUTH_FORMATS })
      .default("standard-webhooks")
      .notNull(),
    replySecret: text("reply_secret"),
    replyDisabledAt: timestamp("reply_disabled_at"),
    replyDisabledReason: text("reply_disabled_reason"),
    lastSeenAt: timestamp("last_seen_at"),
    /** When a bot last filed a question, even one that has its answer. A client that only tests the connection leaves it alone. */
    lastFiledAt: timestamp("last_filed_at"),
    /** When an agent last called list_answers, even to find nothing. */
    answersCheckedAt: timestamp("answers_checked_at"),
    /** What a bot last said of its platform, and when: whether a webhook can start a routine of it. */
    takesWebhook: integer("takes_webhook", { mode: "boolean" }),
    setUpAt: timestamp("set_up_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("source_user_idx").on(table.userId)]
);

export const item = sqliteTable(
  "item",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sourceId: text("source_id")
      .notNull()
      .references(() => source.id, { onDelete: "cascade" }),
    bot: text("bot").notNull(),
    dedupeKey: text("dedupe_key").notNull(),
    /** Set on an update, which the owner only has to read: the name its editions share. Null on an ask. */
    series: text("series"),
    /** Read by nothing. Dropped once no deployed version names it. */
    kind: text("kind")
      .$default(() => "question")
      .notNull(),
    title: text("title").notNull(),
    body: text("body"),
    blocks: text("blocks", { mode: "json" }).$type<ItemBlock[]>(),
    actions: text("actions", { mode: "json" }).$type<ItemAction[]>().notNull(),
    allowText: integer("allow_text", { mode: "boolean" })
      .default(true)
      .notNull(),
    defaultAction: text("default_action"),
    expiresAt: timestamp("expires_at"),
    openUrl: text("open_url"),
    context: text("context", { mode: "json" }).$type<unknown>(),
    status: text("status", { enum: ITEM_STATUSES }).default("open").notNull(),
    snoozedUntil: timestamp("snoozed_until"),
    answer: text("answer", { mode: "json" }).$type<ItemAnswer>(),
    answeredAt: timestamp("answered_at"),
    deliveryState: text("delivery_state", { enum: DELIVERY_STATES }),
    /** When the answer, or the news that the ask expired, reached the platform: by list_answers or by webhook. */
    pickedUpAt: timestamp("picked_up_at"),
    resolvedAt: timestamp("resolved_at"),
    seenAt: timestamp("seen_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex("item_source_bot_dedupe_idx").on(
      table.sourceId,
      table.dedupeKey,
      sql`lower(${table.bot})`
    ),
    // A new edition takes the row of the last one, unless the owner replied to it.
    uniqueIndex("item_series_idx")
      .on(table.sourceId, table.series, sql`lower(${table.bot})`)
      .where(sql`${table.series} is not null and ${table.answer} is null`),
    index("item_user_status_idx").on(
      table.userId,
      table.status,
      table.createdAt
    ),
    index("item_source_status_idx").on(
      table.sourceId,
      table.status,
      table.pickedUpAt
    ),
    index("item_expires_idx").on(table.status, table.expiresAt),
  ]
);

export const delivery = sqliteTable(
  "delivery",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sourceId: text("source_id")
      .notNull()
      .references(() => source.id, { onDelete: "cascade" }),
    itemId: text("item_id").references(() => item.id, { onDelete: "cascade" }),
    eventType: text("event_type").notNull(),
    payload: text("payload").notNull(),
    status: text("status", { enum: DELIVERY_STATUSES })
      .default("pending")
      .notNull(),
    attempts: integer("attempts").default(0).notNull(),
    nextAttemptAt: timestamp("next_attempt_at"),
    lastStatusCode: integer("last_status_code"),
    lastError: text("last_error"),
    deliveredAt: timestamp("delivered_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("delivery_due_idx").on(table.status, table.nextAttemptAt),
    index("delivery_item_idx").on(table.itemId),
    index("delivery_source_idx").on(table.sourceId, table.createdAt),
  ]
);

export const pushDevice = sqliteTable(
  "push_device",
  {
    /** The Expo push token. */
    token: text("token").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    platform: text("platform", { enum: DEVICE_PLATFORMS }).notNull(),
    /** One push whose outcome is still to be read, and when to read it. */
    receiptId: text("receipt_id"),
    receiptDueAt: timestamp("receipt_due_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index("push_device_user_idx").on(table.userId),
    index("push_device_receipt_idx").on(table.receiptDueAt),
  ]
);
