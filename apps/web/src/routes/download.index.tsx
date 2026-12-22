import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";

import { FunkyHeadline } from "@/components/brand/funky-headline";
import { BuildLinks } from "@/components/download/build-links";
import { OS_GUIDES } from "@/components/download/os-guides";
import {
  BrowserLink,
  DownloadButton,
} from "@/components/landing/get-started-actions";
import { LandingShell } from "@/components/landing/landing-shell";
import { PlatformLogo } from "@/components/landing/platform-logos";
import { getRepoStars } from "@/functions/get-repo-stars";
import { appStructuredData } from "@/lib/app-structured-data";
import { DESKTOP_OSES, OS_NAMES } from "@/lib/downloads";
import type { DesktopOs } from "@/lib/downloads";
import { marketingHead } from "@/lib/marketing-head";

const DESCRIPTION =
  "Download the Re:bots desktop app for macOS, Windows and Linux, and answer your AI agents from your menu bar or tray.";

const OsCard = ({ os }: { os: DesktopOs }) => (
  <li className="border-ink bg-card flex flex-col items-start gap-5 rounded-3xl border-2 p-6 [--logo-knockout:var(--card)]">
    <PlatformLogo os={os} className="size-9" />
    <div className="flex flex-1 flex-col gap-1">
      <h2 className="font-heading text-2xl/tight font-semibold tracking-tight">
        {OS_NAMES[os]}
      </h2>
      <p>{OS_GUIDES[os].summary}</p>
    </div>
    <BuildLinks os={os} tone="plain" size="compact" />
    <Link
      to="/download/$os"
      params={{ os }}
      className="outline-ink fine-hover:bg-brand -mx-3 -mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold underline decoration-2 underline-offset-4 focus-visible:outline-2 motion-safe:transition-colors"
    >
      Install on {OS_NAMES[os]}
      <ArrowRightIcon aria-hidden className="size-[1em] flex-none" />
    </Link>
  </li>
);

const DownloadPage = () => {
  const { stars } = Route.useLoaderData();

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
          lines={["Download", { text: "Re:bots.", scale: 1.4 }]}
        />
        <p className="max-w-[46ch] text-lg/relaxed">
          Your inbox, in your menu bar or tray. It counts the asks that are
          waiting and notifies you when a new one lands.
        </p>
        {/* Every build is listed below, so an unknown system needs no pill here. The pill
            comes once the system is known: its room is kept, except at phone width. */}
        <div className="min-h-12 max-md:empty:hidden">
          <DownloadButton fallback={null} />
        </div>
      </section>
      <ul
        aria-label="Every download"
        className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-5 pt-12"
      >
        {DESKTOP_OSES.map((os) => (
          <OsCard key={os} os={os} />
        ))}
      </ul>
      <p className="flex flex-wrap items-center gap-x-5 pt-8 pb-(--section-space)">
        Rather not install anything?
        <BrowserLink />
      </p>
    </LandingShell>
  );
};

export const Route = createFileRoute("/download/")({
  loader: async () => ({ stars: await getRepoStars() }),
  headers: () => ({ "Cache-Control": "public, max-age=300" }),
  staticData: { scheme: "light" },
  head: () => ({
    ...marketingHead({
      path: "/download",
      title: "Download Re:bots for macOS, Windows and Linux",
      description: DESCRIPTION,
    }),
    scripts: [
      appStructuredData({ path: "/download", description: DESCRIPTION }),
    ],
  }),
  component: DownloadPage,
});
