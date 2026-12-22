import { QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";

import Loader from "./components/loader";
import { RouteError } from "./components/route-error";
import { sessionQuery } from "./lib/session-query";
import { toast } from "./lib/toast";
import { routeTree } from "./routeTree.gen";
import { TRPCProvider } from "./utils/trpc";
import { createTrpcClient } from "./utils/trpc-client";
import { isRefusal, trpcErrorCode } from "./utils/trpc-error";

const MAX_RETRIES = 3;

const createQueryClient = () => {
  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (trpcErrorCode(error) === "UNAUTHORIZED") {
          queryClient.removeQueries({ queryKey: sessionQuery.queryKey });
        }
        // Nothing on screen reads it: a preload, or a loader whose route shows the error.
        if (query.getObserversCount() === 0) {
          return;
        }
        toast.error(error.message, {
          action: { label: "Retry", onAction: () => query.invalidate() },
        });
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000,
        // The server never retries: the visitor is waiting for the page.
        retry: (failures, error) =>
          typeof window !== "undefined" &&
          failures < MAX_RETRIES &&
          !isRefusal(error),
      },
    },
  });
  return queryClient;
};

export const getRouter = () => {
  const queryClient = createQueryClient();
  const trpcClient = createTrpcClient();
  const trpc = createTRPCOptionsProxy({
    client: trpcClient,
    queryClient,
  });

  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    // Every preload reaches the loader; TanStack Query decides what is fresh enough.
    defaultPreloadStaleTime: 0,
    context: { trpc, queryClient },
    defaultPendingComponent: () => <Loader />,
    defaultNotFoundComponent: () => (
      <p className="text-muted-foreground p-6 text-sm">
        Nothing here. <a href="/inbox">Go to the inbox</a>.
      </p>
    ),
    defaultErrorComponent: RouteError,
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
