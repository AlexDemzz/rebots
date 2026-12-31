import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { useCountSignUp } from "@/analytics/sign-up";
import { AppShell } from "@/components/app-shell";
import { loginHref } from "@/lib/after-login";
import { userQuery } from "@/lib/user-query";

const AuthLayout = () => {
  const { user } = Route.useRouteContext();
  useCountSignUp(user.signedUpAt);
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
};

export const Route = createFileRoute("/_auth")({
  // The page carries the inbox: Back must not bring it up again after signing out.
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: AuthLayout,
  beforeLoad: async ({ context: { queryClient }, location }) => {
    const user = await queryClient.query(userQuery);
    if (!user) {
      // Forgotten, so signing in is noticed.
      queryClient.removeQueries({ queryKey: userQuery.queryKey });
      throw redirect({ href: loginHref(location.href) });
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
