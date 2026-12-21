import funkyFont from "@fontsource/londrina-solid/files/londrina-solid-latin-900-normal.woff2?url";
import { createFileRoute } from "@tanstack/react-router";

import { Dependable } from "@/components/landing/dependable";
import { DownloadBand } from "@/components/landing/download-band";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHeader } from "@/components/landing/landing-header";
import { OriginStory } from "@/components/landing/origin-story";
import { TryTheInbox } from "@/components/landing/try-the-inbox";
import { getRepoStars } from "@/functions/get-repo-stars";
import { requestOrigin } from "@/lib/request-origin";

const TITLE = "Re:bots: the inbox for everything your AI agents ask you";
const DESCRIPTION =
  "Re:bots is the inbox where your AI agents file each question, approval and to-do as its own item. Answer with a button, a key or a sentence.";

const LandingPage = () => {
  const { origin, now, stars } = Route.useLoaderData();

  return (
    <div className="flex min-h-svh flex-col overflow-x-clip">
      <a
        href="#main"
        className="bg-brand text-ink border-ink outline-ink sr-only rounded-full border-2 px-4 py-2 text-sm font-bold outline-offset-4 focus-visible:not-sr-only focus-visible:fixed focus-visible:start-4 focus-visible:top-4 focus-visible:z-10 focus-visible:outline-2"
      >
        Skip to the content
      </a>
      <LandingHeader stars={stars} />
      <main id="main" className="page-grid flex-1">
        <Hero />
        <TryTheInbox now={now} />
        <OriginStory />
        <HowItWorks origin={origin} />
        <Dependable />
        <DownloadBand />
      </main>
      <LandingFooter />
    </div>
  );
};

export const Route = createFileRoute("/")({
  // No session lookup here: the page is the same for everyone, so it can be cached.
  // The star count is read from KV, never from GitHub, so it doesn't slow the page down.
  loader: async () => ({
    origin: requestOrigin(),
    now: Date.now(),
    stars: await getRepoStars(),
  }),
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: () => {
    const canonical = new URL("/", requestOrigin()).toString();
    return {
      meta: [
        { title: TITLE },
        { name: "description", content: DESCRIPTION },
        { name: "color-scheme", content: "light" },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: DESCRIPTION },
        { property: "og:url", content: canonical },
        { name: "twitter:title", content: TITLE },
        { name: "twitter:description", content: DESCRIPTION },
      ],
      links: [
        { rel: "canonical", href: canonical },
        {
          rel: "preload",
          href: funkyFont,
          as: "font",
          type: "font/woff2",
          crossOrigin: "anonymous",
        },
      ],
    };
  },
  component: LandingPage,
});
