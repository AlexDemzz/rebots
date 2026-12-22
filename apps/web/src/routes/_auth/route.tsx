import { noop } from "@tanstack/react-query";
import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell";
import { sessionQuery } from "@/lib/session-query";

const AuthLayout = () => (
  <AppShell>
    <Outlet />
  </AppShell>
);

export const Route = createFileRoute("/_auth")({
  component: AuthLayout,
  beforeLoad: async ({ context: { queryClient } }) => {
    const session = await queryClient.query(sessionQuery);
    if (!session) {
      // Forgotten, so signing in is noticed.
      queryClient.removeQueries({ queryKey: sessionQuery.queryKey });
      throw redirect({ to: "/login" });
    }
    return { session };
  },
  // What the sidebar shows and the notifications watch. A page still opens without it.
  loader: async ({ context: { queryClient, trpc } }) => {
    await Promise.all([
      queryClient.query({
        ...trpc.inbox.counts.queryOptions(),
        staleTime: "static",
      }),
      queryClient.query({
        ...trpc.sources.list.queryOptions(),
        staleTime: "static",
      }),
      queryClient.query({
        ...trpc.inbox.list.queryOptions({ view: "needs" }),
        staleTime: "static",
      }),
    ]).catch(noop);
  },
});
