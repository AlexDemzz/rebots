import { Button } from "@rebots/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@rebots/ui/components/card";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";

import { FunkyHeadline } from "@/components/brand/funky-headline";
import { BetaLinks } from "@/components/download/beta-links";
import { BuildLinks } from "@/components/download/build-links";
import { OS_GUIDES } from "@/components/download/os-guides";
import {
  BrowserLink,
  DownloadButton,
} from "@/components/landing/get-started-actions";
import { LandingShell } from "@/components/landing/landing-shell";
import { DOWNLOAD_LINES } from "@/components/landing/page-lines";
import { PlatformLogo } from "@/components/landing/platform-logos";
import { appStructuredData } from "@/lib/app-structured-data";
import {
  DESKTOP_OSES,
  MOBILE_BETAS,
  MOBILE_OSES,
  MOBILE_OS_NAMES,
  OS_NAMES,
} from "@/lib/downloads";
import type { DesktopOs, MobileOs } from "@/lib/downloads";
import { DOWNLOAD_OG_IMAGE, marketingHead } from "@/lib/marketing-head";
import { repoStarsQuery } from "@/lib/repo-stars-query";
import { requestPlatform } from "@/lib/request-platform";

const DESCRIPTION =
  "Download the Re:bots desktop app for macOS, Windows and Linux, and answer your AI agents from your menu bar or tray.";

const CARD_GRID =
  "grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-5";

const OsCard = ({ os }: { os: DesktopOs }) => (
  <Card
    variant="outline"
    className="[--logo-knockout:var(--card)]"
    render={<li />}
  >
    <CardHeader className="flex-1 content-start">
      <PlatformLogo os={os} className="mb-4 size-9" />
      <CardTitle
        render={({ children, ...props }) => <h2 {...props}>{children}</h2>}
      >
        {OS_NAMES[os]}
      </CardTitle>
      <CardDescription render={<p />}>{OS_GUIDES[os].summary}</CardDescription>
    </CardHeader>
    <CardContent>
      <BuildLinks os={os} variant="brand-outline" size="xl" />
    </CardContent>
    <CardFooter>
      <Button
        variant="brand-link"
        size="xl"
        className="-mb-2"
        render={<Link to="/download/$os" params={{ os }} />}
      >
        Install on {OS_NAMES[os]}
        <ArrowRightIcon data-icon="inline-end" aria-hidden />
      </Button>
    </CardFooter>
  </Card>
);

const BETA_SUMMARIES: Record<MobileOs, string> = {
  ios: "In beta. It installs through TestFlight, Apple’s free app for betas.",
  android:
    "In beta. Join the group with the Google account of your Play Store, then get the app.",
};

const MobileOsCard = ({ os }: { os: MobileOs }) => {
  const beta = MOBILE_BETAS[os];
  return (
    <Card
      variant="outline"
      className="[--logo-knockout:var(--card)]"
      render={<li />}
    >
      <CardHeader className="flex-1 content-start">
        <PlatformLogo os={os} className="mb-4 size-9" />
        <CardTitle
          render={({ children, ...props }) => <h2 {...props}>{children}</h2>}
        >
          {MOBILE_OS_NAMES[os]}
        </CardTitle>
        <CardDescription render={<p />}>
          {beta ? BETA_SUMMARIES[os] : "Coming soon"}
        </CardDescription>
      </CardHeader>
      {beta ? (
        <CardContent>
          <BetaLinks os={os} beta={beta} />
        </CardContent>
      ) : null}
    </Card>
  );
};

/**
 * What a phone or a tablet gets in place of the download pill. The touch screen decides, in
 * CSS, so it is already there in the server's page, even for an iPad that passes for a Mac.
 */
const MobileStart = () => (
  <div className="hidden flex-col items-start gap-5 pointer-coarse:flex">
    <p className="max-w-[30.5em] text-lg/relaxed">
      The iOS app is in beta: join below. Android is coming soon. Your inbox
      also works here, in your browser.
    </p>
    <Button
      variant="brand"
      size="2xl"
      render={<Link to="/inbox" search={{ view: "needs" }} />}
    >
      Open in your browser
      <ArrowRightIcon data-icon="inline-end" aria-hidden />
    </Button>
  </div>
);

const DownloadPage = () => {
  const { stars, platform } = Route.useLoaderData();

  return (
    <LandingShell stars={stars}>
      <section
        aria-labelledby="download-title"
        className="@container flex flex-col gap-7 pt-2"
      >
        <FunkyHeadline
          as="h1"
          id="download-title"
          className="text-9xl"
          lines={DOWNLOAD_LINES}
        />
        <p className="max-w-[30.5em] text-lg/relaxed">
          Your inbox, in your menu bar or tray. It counts the asks that are
          waiting and notifies you when a new one lands.
        </p>
        {/* Every build is listed below, so an unknown system needs no pill here. Its room is
            kept, because an iPad with a trackpad has the pill until the page runs. */}
        <div className="min-h-12">
          <DownloadButton platform={platform} fallback={<MobileStart />} />
        </div>
      </section>
      {/* On a phone, its own apps come first. */}
      <div className="flex flex-col gap-5 pt-12 pointer-coarse:flex-col-reverse">
        <ul aria-label="Desktop apps" className={CARD_GRID}>
          {DESKTOP_OSES.map((os) => (
            <OsCard key={os} os={os} />
          ))}
        </ul>
        <ul aria-label="Phone apps" className={CARD_GRID}>
          {MOBILE_OSES.map((os) => (
            <MobileOsCard key={os} os={os} />
          ))}
        </ul>
      </div>
      <p className="flex flex-wrap items-center gap-x-5 pt-8 pb-(--section-space)">
        Rather not install anything?
        <BrowserLink />
      </p>
    </LandingShell>
  );
};

export const Route = createFileRoute("/download/")({
  loader: async ({ context: { queryClient } }) => ({
    platform: requestPlatform(),
    stars: await queryClient.query(repoStarsQuery),
  }),
  // Private: the download button is written for the visitor's system.
  headers: () => ({ "Cache-Control": "private, max-age=300" }),
  staticData: { scheme: "light" },
  head: () => ({
    ...marketingHead({
      path: "/download",
      title: "Download Re:bots for macOS, Windows and Linux",
      description: DESCRIPTION,
      image: DOWNLOAD_OG_IMAGE,
    }),
    scripts: [
      appStructuredData({ path: "/download", description: DESCRIPTION }),
    ],
  }),
  component: DownloadPage,
});
