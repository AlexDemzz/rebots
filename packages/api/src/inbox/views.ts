import type { InboxDatabase } from "@rebots/db";
import { item } from "@rebots/db/schema/inbox";
import {
  and,
  count,
  eq,
  gt,
  inArray,
  isNotNull,
  lte,
  or,
  sql,
} from "drizzle-orm";
import type { SQL } from "drizzle-orm";

export const INBOX_VIEWS = ["needs", "snoozed", "waiting", "done"] as const;
export type InboxView = (typeof INBOX_VIEWS)[number];

const undelivered = and(
  eq(item.status, "answered"),
  inArray(item.deliveryState, ["failed", "not_sent"])
);

export const viewCondition = (view: InboxView, now: Date): SQL | undefined => {
  switch (view) {
    case "needs": {
      return or(
        eq(item.status, "open"),
        and(eq(item.status, "snoozed"), lte(item.snoozedUntil, now)),
        undelivered
      );
    }
    case "snoozed": {
      return and(eq(item.status, "snoozed"), gt(item.snoozedUntil, now));
    }
    case "waiting": {
      return and(
        inArray(item.status, ["answered", "delivered"]),
        or(
          eq(item.status, "delivered"),
          sql`coalesce(${item.deliveryState}, '') not in ('failed', 'not_sent')`
        )
      );
    }
    case "done": {
      return inArray(item.status, ["resolved", "expired", "withdrawn"]);
    }
    default: {
      return undefined;
    }
  }
};

/** An update the owner hasn't cleared. It is in their inbox, but nothing waits on it. */
export const isUnreadUpdate = and(
  isNotNull(item.series),
  eq(item.status, "open")
);

/** What the badge counts: the inbox without its updates, which nothing waits on. */
export const needsAnswer = (now: Date) =>
  and(viewCondition("needs", now), sql`not (${isUnreadUpdate})`);

/** How many items each view holds, in all and by source. The inbox's updates are counted apart. A source without items is left out. */
export const countItems = async (
  db: InboxDatabase,
  userId: string,
  now: Date
) => {
  const countIn = (view: InboxView) =>
    count(sql`case when ${viewCondition(view, now)} then 1 end`);
  const rows = await db
    .select({
      sourceId: item.sourceId,
      needs: count(sql`case when ${needsAnswer(now)} then 1 end`),
      updates: count(sql`case when ${isUnreadUpdate} then 1 end`),
      snoozed: countIn("snoozed"),
      waiting: countIn("waiting"),
      done: countIn("done"),
    })
    .from(item)
    .where(eq(item.userId, userId))
    .groupBy(item.sourceId);
  const total = { needs: 0, updates: 0, snoozed: 0, waiting: 0, done: 0 };
  const bySource: Record<string, typeof total> = {};
  for (const { sourceId, ...counts } of rows) {
    bySource[sourceId] = counts;
    total.needs += counts.needs;
    total.updates += counts.updates;
    total.snoozed += counts.snoozed;
    total.waiting += counts.waiting;
    total.done += counts.done;
  }
  return { ...total, bySource };
};
