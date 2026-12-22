import type { AppRouter } from "@rebots/api/routers/index";
import { Toaster } from "@rebots/ui/components/toast";
import type { QueryClient } from "@tanstack/react-query";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useMatches,
} from "@tanstack/react-router";
import type { TRPCOptionsProxy } from "@trpc/tanstack-react-query";

import { CookieToast } from "@/components/cookie-toast";
import { NotFound } from "@/components/not-found";
import { getPostHogKey } from "@/functions/get-posthog-key";
import { requestOrigin } from "@/lib/request-origin";

import appCss from "../index.css?url";

export interface RouterAppContext {
  trpc: TRPCOptionsProxy<AppRouter>;
  queryClient: QueryClient;
}

declare module "@tanstack/react-router" {
  interface StaticDataRouteOption {
    /** "light" keeps a route on paper in both colour schemes. */
    scheme?: "light";
  }
}

const PAPER = "#f9f7ee";

const RootDocument = () => {
  // Nothing when the root itself failed to load.
  const posthogKey = Route.useLoaderData()?.posthogKey ?? null;
  const light = useMatches({
    select: (matches) =>
      matches.some((match) => match.staticData.scheme === "light"),
  });

  return (
    <html lang="en" className={light ? "scheme-light" : undefined}>
      <head>
        <HeadContent />
        {/* Written here because HeadContent keeps a single meta per name. */}
        <meta
          name="theme-color"
          content={PAPER}
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content={light ? PAPER : "#0f0f0f"}
          media="(prefers-color-scheme: dark)"
        />
      </head>
      <body>
        {/* First, so the controls after it stay clickable. */}
        <div aria-hidden data-window-drag />
        <Outlet />
        <Toaster
          className="bottom-[calc(1rem+env(safe-area-inset-bottom))]"
          pauseOnHover={false}
          pauseOnWindowBlur={false}
        />
        <CookieToast posthogKey={posthogKey} />
        <Scripts />
      </body>
    </html>
  );
};

const TITLE = "Re:bots";
const DESCRIPTION =
  "The inbox where your AI agents file questions, approvals and to-dos for you.";
const OG_IMAGE_ALT =
  "Your bots have questions. Three small robots bring their tickets to a blue mailbox.";

export const Route = createRootRouteWithContext<RouterAppContext>()({
  loader: async () => ({ posthogKey: await getPostHogKey() }),
  staleTime: Number.POSITIVE_INFINITY,
  head: () => {
    const ogImage = new URL("/og.png", requestOrigin()).toString();
    return {
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, viewport-fit=cover",
        },
        { name: "color-scheme", content: "light dark" },
        { title: TITLE },
        { name: "description", content: DESCRIPTION },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: TITLE },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: DESCRIPTION },
        { property: "og:image", content: ogImage },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: OG_IMAGE_ALT },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: TITLE },
        { name: "twitter:description", content: DESCRIPTION },
        { name: "twitter:image", content: ogImage },
        { name: "twitter:image:alt", content: OG_IMAGE_ALT },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
    };
  },
  component: RootDocument,
  notFoundComponent: NotFound,
});
