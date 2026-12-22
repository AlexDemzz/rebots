import type { ComponentProps, ReactNode } from "react";

import { LandingFooter } from "./landing-footer";
import { LandingHeader } from "./landing-header";

/** The frame of every marketing page. */
export const LandingShell = ({
  stars,
  footerTone,
  children,
}: {
  /** See LandingHeader. */
  stars: number | null;
  footerTone?: ComponentProps<typeof LandingFooter>["tone"];
  children: ReactNode;
}) => (
  <div className="flex min-h-svh flex-col overflow-x-clip">
    <a
      href="#main"
      className="bg-brand text-ink border-ink outline-ink sr-only rounded-full border-2 px-4 py-2 text-sm font-bold outline-offset-4 focus-visible:not-sr-only focus-visible:fixed focus-visible:start-4 focus-visible:top-4 focus-visible:z-10 focus-visible:outline-2"
    >
      Skip to the content
    </a>
    <LandingHeader stars={stars} />
    <main id="main" className="page-grid flex-1">
      {children}
    </main>
    <LandingFooter stars={stars} tone={footerTone} />
  </div>
);
