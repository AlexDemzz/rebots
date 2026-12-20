import { REPLY_AUTH_FORMATS } from "@openloops/db/inbox-types";
import { session } from "@openloops/db/schema/auth";
import { delivery, item, source } from "@openloops/db/schema/inbox";
import { TRPCError } from "@trpc/server";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { sendTestEvent } from "../inbox/deliveries";
import { requeueUnsent } from "../inbox/items";
import { createSource, updateSourceReply } from "../inbox/sources";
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
  const { replySecret, ...rest } = row;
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
    const [deliveries, bots] = await Promise.all([
      ctx.inbox.db
        .select()
        .from(delivery)
        .where(eq(delivery.sourceId, row.id))
        .orderBy(desc(delivery.createdAt))
        .limit(25),
      ctx.inbox.db
        .select({ bot: item.bot, value: count() })
        .from(item)
        .where(eq(item.sourceId, row.id))
        .groupBy(item.bot),
    ]);
    return {
      ...publicSource(row),
      itemCount: bots.reduce((sum, entry) => sum + entry.value, 0),
      bots: bots.map((entry) => ({ name: entry.bot, items: entry.value })),
      deliveries: deliveries.map(({ payload: _payload, ...rest }) => rest),
    };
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

  testReply: protectedProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      const row = await loadOwned(ctx, ctx.session.user.id, input.id);
      return sendTestEvent(ctx.inbox, row);
    }),

  // The OAuth consent page: the grant being approved will act as this source.
  grantTo: protectedProcedure
    .input(
      z.union([
        z.object({ sourceId: z.string().min(1) }),
        z.object({ name: z.string().trim().min(1).max(60) }),
      ])
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      const granted =
        "sourceId" in input
          ? await loadOwned(ctx, userId, input.sourceId)
          : await createSource(ctx.inbox.db, userId, input.name);
      await ctx.inbox.db
        .update(session)
        .set({ oauthSourceId: granted.id })
        .where(eq(session.id, ctx.session.session.id));
      return { sourceId: granted.id };
    }),

  delete: protectedProcedure.input(idInput).mutation(async ({ ctx, input }) => {
    await loadOwned(ctx, ctx.session.user.id, input.id);
    await ctx.inbox.db.delete(source).where(eq(source.id, input.id));
    return { ok: true };
  }),
});
