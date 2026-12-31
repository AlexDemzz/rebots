import type { AppRouter } from "@rebots/api/routers/index";
import { isTRPCClientError } from "@trpc/client";

export const trpcErrorCode = (error: unknown) =>
  isTRPCClientError<AppRouter>(error) ? error.data?.code : undefined;

/** The name of the call that broke the server, or undefined for any other error. */
export const failedCall = (error: unknown) =>
  isTRPCClientError<AppRouter>(error) &&
  error.data?.code === "INTERNAL_SERVER_ERROR"
    ? (error.data.path ?? "unknown")
    : undefined;
