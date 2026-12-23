import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { LIMITS } from "../inbox/item-input";
import {
  getUserSettings,
  publishToNtfy,
  saveUserSettings,
} from "../inbox/notify";
import { outboundProcedure, protectedProcedure, router } from "../index";
import { toTrpcError } from "./inbox";

export const settingsRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    const settings = await getUserSettings(ctx.inbox.db, ctx.session.user.id);
    return { ntfyServer: settings.ntfyServer, ntfyTopic: settings.ntfyTopic };
  }),

  update: protectedProcedure
    .input(
      z.object({
        ntfyServer: z.url({ protocol: /^https?$/u }).max(LIMITS.url),
        ntfyTopic: z
          .string()
          .trim()
          .regex(/^[\w-]{1,64}$/u, "Letters, digits, '_' and '-' only")
          .nullable(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await saveUserSettings(
        ctx.inbox.db,
        ctx.inbox.baseUrl,
        ctx.session.user.id,
        input
      ).catch(toTrpcError);
      return input;
    }),

  testNotification: outboundProcedure.mutation(async ({ ctx }) => {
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
        title: "Re:bots",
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
