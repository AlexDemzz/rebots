import type { AppRouter } from "@openloops/api/routers/index";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";
import superjson from "superjson";

import Loader from "./components/loader";
import { toast } from "./lib/toast";
import { routeTree } from "./routeTree.gen";
import { TRPCProvider } from "./utils/trpc";

const createQueryClient = () =>
  new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        toast.error(error.message, {
          action: { label: "Retry", onAction: () => query.invalidate() },
        });
      },
    }),
    defaultOptions: { queries: { staleTime: 60 * 1000 } },
  });

const trpcClient = createTRPCClient<AppRouter>({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch(url, options) {
        return fetch(url, {
          ...options,
          credentials: "include",
        });
      },
    }),
  ],
});

export const getRouter = () => {
  const queryClient = createQueryClient();
  const trpc = createTRPCOptionsProxy({
    client: trpcClient,
    queryClient,
  });

  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    context: { trpc, queryClient },
    defaultPendingComponent: () => <Loader />,
    defaultNotFoundComponent: () => (
      <p className="text-muted-foreground p-6 text-sm">
        Nothing here. <a href="/inbox">Go to the inbox</a>.
      </p>
    ),
    defaultErrorComponent: ({ error, reset }) => (
      <div className="flex flex-col items-start gap-2 p-6 text-sm">
        <p className="font-medium">This screen failed to load.</p>
        <p className="text-muted-foreground text-xs">
          {error instanceof Error ? error.message : "Unknown error"}
        </p>
        <button
          type="button"
          className="underline underline-offset-2"
          onClick={reset}
        >
          Try again
        </button>
      </div>
    ),
    Wrap: ({ children }) => (
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
    ),
  });

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
  });

  return router;
};

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
