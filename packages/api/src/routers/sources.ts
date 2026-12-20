import { REPLY_AUTH_FORMATS } from "@openloops/db/inbox-types";
import { delivery, item, source } from "@openloops/db/schema/inbox";
import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, max, ne } from "drizzle-orm";
import { z } from "zod";

import { sendTestEvent } from "../inbox/deliveries";
import { SAMPLE_BOT, fileItem, requeueUnsent } from "../inbox/items";
import {
  createSource,
  rotateSourceKey,
  updateSourceReply,
} from "../inbox/sources";
import { protectedProcedure, router } from "../index";
import { toTrpcError, viewCondition } from "./inbox";

const idInput = z.object({ id: z.string().min(1) });

const replyInput = z
  .object({
    id: z.string().min(1),
    replyUrl: z.url({ protocol: /^https?$/u }).nullable(),
    replyAuth: z.enum(REPLY_AUTH_FORMATS),
    replySecret: z.string().trim().min(1).max(500).nullable().optional(),
  })
  .refine(
    (input) =>
      !input.replyUrl ||
      input.replyAuth === "none" ||
      input.replySecret !== null,
    {
      path: ["replySecret"],
      message: "This auth format needs a secret",
    }
  );

const publicSource = (row: typeof source.$inferSelect) => {
  const { keyHash: _keyHash, replySecret, ...rest } = row;
  return { ...rest, hasReplySecret: Boolean(replySecret) };
};

const loadOwned = async (
  ctx: { inbox: { db: Parameters<typeof createSource>[0] } },
  userId: string,
  id: string
) => {
  const [row] = await ctx.inbox.db
    .select()
    .from(source)
    .where(and(eq(source.id, id), eq(source.userId, userId)))
    .limit(1);
  if (!row) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Source not found" });
  }
  return row;
};

export const sourcesRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;
    const [rows, openCounts] = await Promise.all([
      ctx.inbox.db
        .select()
        .from(source)
        .where(eq(source.userId, userId))
        .orderBy(desc(source.createdAt)),
      ctx.inbox.db
        .select({ sourceId: item.sourceId, value: count() })
        .from(item)
        .where(
          and(eq(item.userId, userId), viewCondition("needs", ctx.inbox.now()))
        )
        .groupBy(item.sourceId),
    ]);
    const openBySource = new Map(
      openCounts.map((row) => [row.sourceId, row.value])
    );
    return rows.map((row) => ({
      ...publicSource(row),
      openCount: openBySource.get(row.id) ?? 0,
    }));
  }),

  get: protectedProcedure.input(idInput).query(async ({ ctx, input }) => {
    const row = await loadOwned(ctx, ctx.session.user.id, input.id);
    const realItems = and(eq(item.sourceId, row.id), ne(item.bot, SAMPLE_BOT));
    const [deliveries, bots, sample, delivered, pickedUp] = await Promise.all([
      ctx.inbox.db
        .select()
        .from(delivery)
        .where(eq(delivery.sourceId, row.id))
        .orderBy(desc(delivery.createdAt))
        .limit(25),
      ctx.inbox.db
        .select({ bot: item.bot, value: count() })
        .from(item)
        .where(realItems)
        .groupBy(item.bot),
      ctx.inbox.db
        .select({ id: item.id })
        .from(item)
        .where(and(eq(item.sourceId, row.id), eq(item.bot, SAMPLE_BOT)))
        .limit(1),
      ctx.inbox.db
        .select({ at: max(delivery.deliveredAt) })
        .from(delivery)
        .where(
          and(
            eq(delivery.sourceId, row.id),
            eq(delivery.eventType, "inbox.item.answered"),
            eq(delivery.status, "delivered")
          )
        ),
      ctx.inbox.db
        .select({ at: max(item.updatedAt) })
        .from(item)
        .where(and(realItems, eq(item.deliveryState, "picked_up"))),
    ]);
    const reachedTimes = [delivered[0]?.at, pickedUp[0]?.at]
      .filter((value): value is Date => value instanceof Date)
      .map((value) => value.getTime());
    return {
      ...publicSource(row),
      itemCount: bots.reduce((sum, entry) => sum + entry.value, 0),
      sampleFiled: sample.length > 0,
      lastAnswerReachedAt: reachedTimes.length
        ? new Date(Math.max(...reachedTimes))
        : null,
      bots: bots.map((entry) => ({ name: entry.bot, items: entry.value })),
      deliveries: deliveries.map(({ payload: _payload, ...rest }) => rest),
    };
  }),

  create: protectedProcedure
    .input(z.object({ name: z.string().trim().min(1).max(60) }))
    .mutation(async ({ ctx, input }) => {
      const created = await createSource(
        ctx.inbox.db,
        ctx.session.user.id,
        input.name
      );
      return { source: publicSource(created.source), key: created.key };
    }),

  rename: protectedProcedure
    .input(
      z.object({
        id: z.string().min(1),
        name: z.string().trim().min(1).max(60),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await loadOwned(ctx, ctx.session.user.id, input.id);
      const [updated] = await ctx.inbox.db
        .update(source)
        .set({ name: input.name })
        .where(eq(source.id, input.id))
        .returning();
      return updated ? publicSource(updated) : null;
    }),

  updateReply: protectedProcedure
    .input(replyInput)
    .mutation(async ({ ctx, input }) => {
      const updated = await updateSourceReply(ctx.inbox.db, {
        userId: ctx.session.user.id,
        sourceId: input.id,
        replyUrl: input.replyUrl,
        replyAuth: input.replyAuth,
        replySecret: input.replyUrl ? input.replySecret : null,
        masterSecret: ctx.inbox.masterSecret,
      }).catch(toTrpcError);
      const requeued = await requeueUnsent(ctx.inbox.db, {
        sourceId: updated.id,
        baseUrl: ctx.inbox.baseUrl,
        now: ctx.inbox.now(),
      });
      return { ...publicSource(updated), requeued };
    }),

  rotateKey: protectedProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      const rotated = await rotateSourceKey(
        ctx.inbox.db,
        ctx.session.user.id,
        input.id
      ).catch(toTrpcError);
      return { source: publicSource(rotated.source), key: rotated.key };
    }),

  testReply: protectedProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      const row = await loadOwned(ctx, ctx.session.user.id, input.id);
      return sendTestEvent(ctx.inbox, row);
    }),

  fileSample: protectedProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      const row = await loadOwned(ctx, ctx.session.user.id, input.id);
      const result = await fileItem(ctx.inbox.db, row, {
        bot: SAMPLE_BOT,
        dedupeKey: `sample-${row.id}`,
        kind: "decision",
        title: "Is this how you want bots to ask you things?",
        body: "This is a sample item. Bots file items like this one through the API. Pick an answer to see where it goes.",
        blocks: null,
        actions: [
          { id: "yes", label: "Looks good", style: "primary" },
          { id: "no", label: "Not yet" },
        ],
        allowText: true,
        defaultAction: null,
        expiresAt: null,
        openUrl: null,
        context: { sample: true },
      });
      return { itemId: result.item.id, outcome: result.outcome };
    }),

  delete: protectedProcedure.input(idInput).mutation(async ({ ctx, input }) => {
    await loadOwned(ctx, ctx.session.user.id, input.id);
    await ctx.inbox.db.delete(source).where(eq(source.id, input.id));
    return { ok: true };
  }),
});
