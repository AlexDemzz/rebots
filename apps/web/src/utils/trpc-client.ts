import { appRouter } from "@rebots/api/routers/index";
import type { AppRouter } from "@rebots/api/routers/index";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createTRPCClient, httpBatchLink, localLink } from "@trpc/client";
import superjson from "superjson";

import { createContext } from "../context";

/** Over HTTP in the browser. While the server renders, straight into the router, as the visitor. */
export const createTrpcClient = createIsomorphicFn()
  .server(() =>
    createTRPCClient<AppRouter>({
      links: [
        localLink({
          router: appRouter,
          transformer: superjson,
          createContext: () => createContext({ req: getRequest() }),
        }),
      ],
    })
  )
  .client(() =>
    createTRPCClient<AppRouter>({
      links: [
        httpBatchLink({
          url: "/api/trpc",
          transformer: superjson,
          fetch: (url, options) =>
            fetch(url, { ...options, credentials: "include" }),
        }),
      ],
    })
  );
