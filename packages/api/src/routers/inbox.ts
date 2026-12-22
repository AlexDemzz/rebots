import { delivery, item, source } from "@rebots/db/schema/inbox";
import { TRPCError } from "@trpc/server";
import {
  and,
  asc,
  count,
  desc,
  eq,
  getColumns,
  gt,
  inArray,
  lte,
  or,
  sql,
} from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { z } from "zod";

import { retryDeliveryNow, scheduleDelivery } from "../inbox/deliveries";
import { InboxError } from "../inbox/errors";
import {
  answerItem,
  closeItem,
  contentVersion,
  markSeen,
  snoozeItem,
  undoAnswer,
} from "../inbox/items";
import { UNDO_WINDOW_MS } from "../inbox/retry";
import { protectedProcedure, router } from "../index";

export const INBOX_VIEWS = ["needs", "snoozed", "waiting", "done"] as const;
export type InboxView = (typeof INBOX_VIEWS)[number];

// What only the item itself shows stays out of the list, which is polled.
const {
  blocks: _blocks,
  body: _body,
  context: _context,
  ...listColumns
} = getColumns(item);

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

const trpcCodeFor = (status: number) => {
  switch (status) {
    case 404: {
      return "NOT_FOUND";
    }
    case 409: {
      return "CONFLICT";
    }
    default: {
      return "BAD_REQUEST";
    }
  }
};

export const toTrpcError = (error: unknown): never => {
  if (error instanceof InboxError) {
    throw new TRPCError({
      code: trpcCodeFor(error.status),
      message: error.message,
    });
  }
  throw error;
};

const idInput = z.object({ id: z.string().min(1) });

export const inboxRouter = router({
  counts: protectedProcedure.query(async ({ ctx }) => {
    const now = ctx.inbox.now();
    const userId = ctx.session.user.id;
    const countIn = (view: InboxView) =>
      count(sql`case when ${viewCondition(view, now)} then 1 end`);
    const [row] = await ctx.inbox.db
      .select({
        needs: countIn("needs"),
        snoozed: countIn("snoozed"),
        waiting: countIn("waiting"),
        done: countIn("done"),
      })
      .from(item)
      .where(eq(item.userId, userId));
    return row ?? { needs: 0, snoozed: 0, waiting: 0, done: 0 };
  }),

  list: protectedProcedure
    .input(
      z.object({
        view: z.enum(INBOX_VIEWS).default("needs"),
        sourceId: z.string().optional(),
        kind: z.enum(["question", "decision", "approval", "todo"]).optional(),
        limit: z.number().int().min(1).max(200).default(100),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions = [
        eq(item.userId, ctx.session.user.id),
        viewCondition(input.view, ctx.inbox.now()),
      ];
      if (input.sourceId) {
        conditions.push(eq(item.sourceId, input.sourceId));
      }
      if (input.kind) {
        conditions.push(eq(item.kind, input.kind));
      }
      const rows = await ctx.inbox.db
        .select({
          ...listColumns,
          sourceName: source.name,
          sourceLogo: source.logo,
        })
        .from(item)
        .innerJoin(source, eq(source.id, item.sourceId))
        .where(and(...conditions))
        .orderBy(
          ...(input.view === "needs"
            ? [
                sql`${item.expiresAt} is null`,
                asc(item.expiresAt),
                asc(item.createdAt),
              ]
            : [desc(item.updatedAt)])
        )
        .limit(input.limit);
      return rows;
    }),

  get: protectedProcedure.input(idInput).query(async ({ ctx, input }) => {
    const [row] = await ctx.inbox.db
      .select({
        item,
        source: {
          id: source.id,
          name: source.name,
          logo: source.logo,
          replyUrl: source.replyUrl,
          replyDisabledAt: source.replyDisabledAt,
        },
      })
      .from(item)
      .innerJoin(source, eq(source.id, item.sourceId))
      .where(and(eq(item.id, input.id), eq(item.userId, ctx.session.user.id)))
      .limit(1);
    if (!row) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Item not found" });
    }
    const deliveries = await ctx.inbox.db
      .select()
      .from(delivery)
      .where(eq(delivery.itemId, input.id))
      .orderBy(desc(delivery.createdAt))
      .limit(10);
    return {
      ...row.item,
      version: await contentVersion(row.item),
      source: {
        ...row.source,
        replyMode: row.source.replyUrl ? "webhook" : "pull",
      },
      deliveries: deliveries.map(({ payload: _payload, ...rest }) => rest),
      undoUntil: row.item.answeredAt
        ? new Date(row.item.answeredAt.getTime() + UNDO_WINDOW_MS)
        : null,
    };
  }),

  answer: protectedProcedure
    .input(
      z.object({
        id: z.string().min(1),
        action: z.string().min(1).nullable(),
        text: z.string().max(4000).nullable(),
        // Missing only from a tab or a desktop app opened before the check existed.
        version: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const result = await answerItem(ctx.inbox.db, {
        userId: ctx.session.user.id,
        itemId: input.id,
        action: input.action,
        text: input.text,
        by: "owner",
        version: input.version,
        baseUrl: ctx.inbox.baseUrl,
        now: ctx.inbox.now(),
      }).catch(toTrpcError);
      if (result.deliveryId) {
        scheduleDelivery(
          ctx.inbox,
          result.deliveryId,
          new Date(ctx.inbox.now().getTime() + UNDO_WINDOW_MS)
        );
      }
      return {
        item: result.item,
        undoUntil: new Date(ctx.inbox.now().getTime() + UNDO_WINDOW_MS),
      };
    }),

  undo: protectedProcedure.input(idInput).mutation(({ ctx, input }) =>
    undoAnswer(ctx.inbox.db, {
      userId: ctx.session.user.id,
      itemId: input.id,
      now: ctx.inbox.now(),
    }).catch(toTrpcError)
  ),

  close: protectedProcedure.input(idInput).mutation(({ ctx, input }) =>
    closeItem(ctx.inbox.db, {
      userId: ctx.session.user.id,
      itemId: input.id,
      now: ctx.inbox.now(),
    }).catch(toTrpcError)
  ),

  snooze: protectedProcedure
    .input(z.object({ id: z.string().min(1), until: z.date().nullable() }))
    .mutation(({ ctx, input }) =>
      snoozeItem(ctx.inbox.db, {
        userId: ctx.session.user.id,
        itemId: input.id,
        until: input.until,
      }).catch(toTrpcError)
    ),

  markSeen: protectedProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      await markSeen(
        ctx.inbox.db,
        ctx.session.user.id,
        input.id,
        ctx.inbox.now()
      );
      return { ok: true };
    }),

  retryDelivery: protectedProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      const result = await retryDeliveryNow(
        ctx.inbox,
        ctx.session.user.id,
        input.id
      );
      if (!result) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Nothing to retry" });
      }
      return result;
    }),
});
