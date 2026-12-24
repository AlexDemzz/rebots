import { createFileRoute } from "@tanstack/react-router";

import { Dependable } from "@/components/landing/dependable";
import { DownloadBand } from "@/components/landing/download-band";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LandingShell } from "@/components/landing/landing-shell";
import { OriginStory } from "@/components/landing/origin-story";
import { TryTheInbox } from "@/components/landing/try-the-inbox";
import { appStructuredData } from "@/lib/app-structured-data";
import { marketingHead } from "@/lib/marketing-head";
import { organizationStructuredData } from "@/lib/organization-structured-data";
import { repoStarsQuery } from "@/lib/repo-stars-query";
import { requestOrigin } from "@/lib/request-origin";
import { requestPlatform } from "@/lib/request-platform";

const DESCRIPTION =
  "Re:bots is the inbox where your AI agents file every question, approval and to-do. Answer with a button, a key or a sentence.";

const LandingPage = () => {
  const { origin, now, stars, platform } = Route.useLoaderData();

  return (
    <LandingShell stars={stars} footerTone="brand">
      <Hero platform={platform} />
      <TryTheInbox now={now} />
      <OriginStory />
      <HowItWorks origin={origin} />
      <Dependable />
      <DownloadBand platform={platform} />
    </LandingShell>
  );
};

export const Route = createFileRoute("/")({
  // No session lookup here, so the visitor's browser can cache the page.
  // The star count is read from KV, never from GitHub, so it doesn't slow the page down.
  loader: async ({ context: { queryClient } }) => ({
    origin: requestOrigin(),
    now: Date.now(),
    platform: requestPlatform(),
    stars: await queryClient.query(repoStarsQuery),
  }),
  // Private: the download button is written for the visitor's system.
  headers: () => ({ "Cache-Control": "private, max-age=300" }),
  staticData: { scheme: "light" },
  head: () => ({
    ...marketingHead({
      path: "/",
      title: "Re:bots: the inbox for everything your AI agents ask you",
      description: DESCRIPTION,
    }),
    scripts: [
      organizationStructuredData(DESCRIPTION),
      appStructuredData({ path: "/download", description: DESCRIPTION }),
    ],
  }),
  component: LandingPage,
});
