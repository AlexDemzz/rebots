import { createFileRoute } from "@tanstack/react-router";

import { Dependable } from "@/components/landing/dependable";
import { DownloadBand } from "@/components/landing/download-band";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LandingShell } from "@/components/landing/landing-shell";
import { OriginStory } from "@/components/landing/origin-story";
import { TryTheInbox } from "@/components/landing/try-the-inbox";
import { marketingHead } from "@/lib/marketing-head";
import { repoStarsQuery } from "@/lib/repo-stars-query";
import { requestOrigin } from "@/lib/request-origin";

const LandingPage = () => {
  const { origin, now, stars } = Route.useLoaderData();

  return (
    <LandingShell stars={stars} footerTone="brand">
      <Hero />
      <TryTheInbox now={now} />
      <OriginStory />
      <HowItWorks origin={origin} />
      <Dependable />
      <DownloadBand />
    </LandingShell>
  );
};

export const Route = createFileRoute("/")({
  // No session lookup here: the page is the same for everyone, so it can be cached.
  // The star count is read from KV, never from GitHub, so it doesn't slow the page down.
  loader: async ({ context: { queryClient } }) => ({
    origin: requestOrigin(),
    now: Date.now(),
    stars: await queryClient.query(repoStarsQuery),
  }),
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: () =>
    marketingHead({
      path: "/",
      title: "Re:bots: the inbox for everything your AI agents ask you",
      description:
        "Re:bots is the inbox where your AI agents file each question, approval and to-do as its own item. Answer with a button, a key or a sentence.",
    }),
  component: LandingPage,
});
