import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell";
import { userQuery } from "@/lib/user-query";

const AuthLayout = () => (
  <AppShell>
    <Outlet />
  </AppShell>
);

export const Route = createFileRoute("/_auth")({
  // The page carries the inbox: Back must not bring it up again after signing out.
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: AuthLayout,
  beforeLoad: async ({ context: { queryClient } }) => {
    const user = await queryClient.query(userQuery);
    if (!user) {
      // Forgotten, so signing in is noticed.
      queryClient.removeQueries({ queryKey: userQuery.queryKey });
      throw redirect({ to: "/login" });
    }
    return { user };
  },
  // What the sidebar shows. A page still opens without it.
  loader: async ({ context: { queryClient, trpc } }) => {
    await Promise.allSettled([
      queryClient.query({
        ...trpc.inbox.counts.queryOptions(),
        staleTime: "static",
      }),
      queryClient.query({
        ...trpc.sources.list.queryOptions(),
        staleTime: "static",
      }),
    ]);
  },
});
