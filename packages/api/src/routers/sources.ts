import {
  REPLY_AUTH_FORMATS,
  SOURCE_LOGOS,
  SOURCE_NAME_MAX,
} from "@rebots/db/inbox-types";
import { delivery, item, source } from "@rebots/db/schema/inbox";
import { TRPCError } from "@trpc/server";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { AGENT_LINE } from "../inbox/agent-rules";
import { disconnectAgent, lastSourceOf, listAgents } from "../inbox/agents";
import { sendTestEvent } from "../inbox/deliveries";
import { LIMITS } from "../inbox/item-input";
import { requeueUnsent } from "../inbox/items";
import {
  createSource,
  deleteSource,
  updateSourceIdentity,
  updateSourceReply,
} from "../inbox/sources";
import { viewCondition } from "../inbox/views";
import { outboundProcedure, protectedProcedure, router } from "../index";
import { toTrpcError } from "./inbox";

const idInput = z.object({ id: z.string().min(1) });

const identityInput = z.object({
  name: z.string().trim().min(1).max(SOURCE_NAME_MAX),
  logo: z.enum(SOURCE_LOGOS).nullable(),
});

const replyInput = z
  .object({
    id: z.string().min(1),
    replyUrl: z
      .url({ protocol: /^https?$/u })
      .max(LIMITS.url)
      .nullable(),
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
  /** For the phone apps: the copy they carry is as old as their last update. */
  agentLine: protectedProcedure.query(() => AGENT_LINE),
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
    const [deliveries, bots, agents] = await Promise.all([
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
      listAgents(ctx.inbox.db, {
        userId: ctx.session.user.id,
        sourceId: row.id,
      }),
    ]);
    return {
      ...publicSource(row),
      agents,
      itemCount: bots.reduce((sum, entry) => sum + entry.value, 0),
      bots: bots.map((entry) => ({ name: entry.bot, items: entry.value })),
      deliveries: deliveries.map(({ payload: _payload, ...rest }) => rest),
    };
  }),

  /** The source to suggest to an agent that asks to connect: the one it had, or none for a stranger. */
  lastOfAgent: protectedProcedure
    .input(z.object({ clientId: z.string() }))
    .query(({ ctx, input }) =>
      lastSourceOf(ctx.inbox.db, {
        userId: ctx.session.user.id,
        clientId: input.clientId,
      })
    ),

  disconnectAgent: protectedProcedure
    .input(idInput.extend({ clientId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      await disconnectAgent(ctx.inbox.db, {
        userId: ctx.session.user.id,
        sourceId: input.id,
        clientId: input.clientId,
      }).catch(toTrpcError);
      return { ok: true };
    }),

  updateIdentity: protectedProcedure
    .input(idInput.extend(identityInput.shape))
    .mutation(async ({ ctx, input }) =>
      publicSource(
        await updateSourceIdentity(ctx.inbox.db, {
          userId: ctx.session.user.id,
          sourceId: input.id,
          name: input.name,
          logo: input.logo,
        }).catch(toTrpcError)
      )
    ),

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
        baseUrl: ctx.inbox.baseUrl,
      }).catch(toTrpcError);
      const requeued = await requeueUnsent(ctx.inbox.db, {
        sourceId: updated.id,
        baseUrl: ctx.inbox.baseUrl,
        now: ctx.inbox.now(),
      });
      return { ...publicSource(updated), requeued };
    }),

  testReply: outboundProcedure
    .input(idInput)
    .mutation(async ({ ctx, input }) => {
      const row = await loadOwned(ctx, ctx.session.user.id, input.id);
      return sendTestEvent(ctx.inbox, row);
    }),

  create: protectedProcedure
    .input(identityInput)
    .mutation(async ({ ctx, input }) =>
      publicSource(
        await createSource(
          ctx.inbox.db,
          ctx.session.user.id,
          input.name,
          input.logo
        ).catch(toTrpcError)
      )
    ),

  delete: protectedProcedure.input(idInput).mutation(async ({ ctx, input }) => {
    await loadOwned(ctx, ctx.session.user.id, input.id);
    await deleteSource(ctx.inbox.db, input.id);
    return { ok: true };
  }),
});
