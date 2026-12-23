import { protectedProcedure, publicProcedure, router } from "../index";
import { devicesRouter } from "./devices";
import { inboxRouter } from "./inbox";
import { sourcesRouter } from "./sources";

export const appRouter = router({
  healthCheck: publicProcedure.query(() => "OK"),
  me: protectedProcedure.query(({ ctx }) => ctx.session.user),
  inbox: inboxRouter,
  sources: sourcesRouter,
  devices: devicesRouter,
});

export type AppRouter = typeof appRouter;
