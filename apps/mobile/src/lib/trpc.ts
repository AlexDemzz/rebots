import type { AppRouter } from "@rebots/api/routers/index";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import superjson from "superjson";

import { authClient } from "./auth-client";
import { API_URL } from "./env";
import { renewSession } from "./renew-session";

export const { TRPCProvider, useTRPC, useTRPCClient } =
  createTRPCContext<AppRouter>();

export const trpcClient = createTRPCClient<AppRouter>({
  links: [
    httpBatchLink({
      url: `${API_URL}/api/trpc`,
      transformer: superjson,
      headers: async () => {
        await renewSession();
        const cookie = await authClient.getCookie();
        return cookie ? { cookie } : {};
      },
      // The cookie above is the only one: the system's own jar would add a stale copy.
      fetch: (url, options) => fetch(url, { ...options, credentials: "omit" }),
    }),
  ],
});
