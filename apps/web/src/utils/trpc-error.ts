import type { AppRouter } from "@rebots/api/routers/index";
import { TRPCClientError } from "@trpc/client";

const trpcErrorData = (error: unknown) =>
  error instanceof TRPCClientError
    ? (error as TRPCClientError<AppRouter>).data
    : undefined;

export const trpcErrorCode = (error: unknown) => trpcErrorData(error)?.code;

/** The API understood the request and said no: asking again gets the same answer. */
export const isRefusal = (error: unknown) => {
  const status = trpcErrorData(error)?.httpStatus;
  return status !== undefined && status >= 400 && status < 500;
};
