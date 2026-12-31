import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { isTRPCClientError } from "@trpc/client";
import { createTRPCOptionsProxy } from "@trpc/tanstack-react-query";

import { captureCrash } from "./analytics/crash-reports";
import Loader from "./components/loader";
import { RouteError } from "./components/route-error";
import { toast } from "./lib/toast";
import { userQuery } from "./lib/user-query";
import { routeTree } from "./routeTree.gen";
import { TRPCProvider } from "./utils/trpc";
import { createTrpcClient } from "./utils/trpc-client";
import { failedCall, trpcErrorCode } from "./utils/trpc-error";

export const getRouter = () => {
  // When the API refuses the session, asking who is signed in again leads to the login page.
  const leaveEndedSession = (error: unknown) => {
    const ended = trpcErrorCode(error) === "UNAUTHORIZED";
    if (ended && queryClient.getQueryData(userQuery.queryKey)) {
      queryClient.removeQueries({ queryKey: userQuery.queryKey });
      router.invalidate();
    }
    const call = failedCall(error);
    if (call) {
      void captureCrash(error, { call });
    }
    return ended;
  };
  const queryClient: QueryClient = new QueryClient({
    mutationCache: new MutationCache({ onError: leaveEndedSession }),
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (leaveEndedSession(error)) {
          return;
        }
        // Nothing on screen reads it: a preload, or a loader whose route shows the error.
        if (query.getObserversCount() === 0) {
          return;
        }
        toast.error(error.message, {
          action: {
            label: "Retry",
            onAction: () =>
              queryClient.invalidateQueries({ queryKey: query.queryKey }),
          },
        });
      },
    }),
    defaultOptions: { queries: { staleTime: 60 * 1000 } },
  });
  // Set here because a query sent by the server loses its own gcTime.
  queryClient.setQueryDefaults(userQuery.queryKey, {
    gcTime: Number.POSITIVE_INFINITY,
  });
  const trpcClient = createTrpcClient();
  const trpc = createTRPCOptionsProxy({
    client: trpcClient,
    queryClient,
  });

  const router = createTanStackRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    // TanStack Query holds the data, so the router keeps no copy of a preload.
    defaultPreloadStaleTime: 0,
    context: { trpc, queryClient },
    // Otherwise a skeleton stays up for half a second, even once its data is there.
    defaultPendingMinMs: 0,
    defaultPendingComponent: () => <Loader />,
    defaultNotFoundComponent: () => (
      <p className="text-muted-foreground p-6 text-sm">
        Nothing here. <a href="/inbox">Go to the inbox</a>.
      </p>
    ),
    defaultErrorComponent: RouteError,
    defaultOnCatch: (error) => {
      // What a call was refused is no crash, and a call that failed is already counted above.
      if (!isTRPCClientError(error)) {
        void captureCrash(error);
      }
    },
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
