import type { AppRouter } from "@rebots/api/routers/index";
import { isTRPCClientError } from "@trpc/client";

export const trpcErrorCode = (error: unknown) =>
  isTRPCClientError<AppRouter>(error) ? error.data?.code : undefined;
