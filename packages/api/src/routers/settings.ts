import { userSettings } from "@openloops/db/schema/inbox";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { getUserSettings, publishToNtfy } from "../inbox/notify";
import { protectedProcedure, router } from "../index";

export const settingsRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    const settings = await getUserSettings(ctx.inbox.db, ctx.session.user.id);
    return { ntfyServer: settings.ntfyServer, ntfyTopic: settings.ntfyTopic };
  }),

  update: protectedProcedure
    .input(
      z.object({
        ntfyServer: z.url({ protocol: /^https?$/u }),
        ntfyTopic: z
          .string()
          .trim()
          .regex(/^[\w-]{1,64}$/u, "Letters, digits, '_' and '-' only")
          .nullable(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.inbox.db
        .insert(userSettings)
        .values({ userId: ctx.session.user.id, ...input })
        .onConflictDoUpdate({ target: userSettings.userId, set: input });
      return input;
    }),

  testNotification: protectedProcedure.mutation(async ({ ctx }) => {
    const settings = await getUserSettings(ctx.inbox.db, ctx.session.user.id);
    if (!settings.ntfyTopic) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Set a topic first",
      });
    }
    const ok = await publishToNtfy(
      ctx.inbox.fetch,
      { server: settings.ntfyServer, topic: settings.ntfyTopic },
      {
        title: "OpenLoops",
        body: "Notifications work. New items will show up here.",
        click: new URL("/inbox", ctx.inbox.baseUrl).toString(),
        priority: 3,
        tags: ["white_check_mark"],
      }
    ).catch(() => false);
    if (!ok) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "ntfy did not accept the message",
      });
    }
    return { ok };
  }),
});
