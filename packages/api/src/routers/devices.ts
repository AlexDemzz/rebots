import { DEVICE_PLATFORMS } from "@rebots/db/inbox-types";
import { z } from "zod";

import {
  expoPushTokenSchema,
  registerDevice,
  unregisterDevice,
} from "../inbox/devices";
import { protectedProcedure, router } from "../index";

export const devicesRouter = router({
  register: protectedProcedure
    .input(
      z.object({
        token: expoPushTokenSchema,
        platform: z.enum(DEVICE_PLATFORMS),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await registerDevice(ctx.inbox.db, {
        userId: ctx.session.user.id,
        ...input,
      });
      return { ok: true };
    }),

  unregister: protectedProcedure
    .input(z.object({ token: expoPushTokenSchema }))
    .mutation(async ({ ctx, input }) => {
      await unregisterDevice(ctx.inbox.db, {
        userId: ctx.session.user.id,
        token: input.token,
      });
      return { ok: true };
    }),
});
