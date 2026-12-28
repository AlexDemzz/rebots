import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";

import type { Context } from "./context";
import type { InboxRuntime } from "./inbox/runtime";

export const t = initTRPC.context<Context>().create({ transformer: superjson });

export const { router } = t;

export const publicProcedure = t.procedure;

const tooManyRequests = (message: string) =>
  new TRPCError({ code: "TOO_MANY_REQUESTS", message });

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Authentication required",
      cause: "No session",
    });
  }
  // Counted here and not by request: one request can carry many calls.
  if (!(await ctx.inbox.allow("api", ctx.session.user.id))) {
    throw tooManyRequests("Too many requests. Wait a minute.");
  }
  return next({
    ctx: {
      ...ctx,
      session: ctx.session,
    },
  });
});

/** For what makes the inbox call another server on demand. */
export const spendOutbound = async (inbox: InboxRuntime, userId: string) => {
  if (!(await inbox.allow("outbound", userId))) {
    throw tooManyRequests("Too many tries in a row. Wait a minute.");
  }
};

export const outboundProcedure = protectedProcedure.use(
  async ({ ctx, next }) => {
    await spendOutbound(ctx.inbox, ctx.session.user.id);
    return next();
  }
);
