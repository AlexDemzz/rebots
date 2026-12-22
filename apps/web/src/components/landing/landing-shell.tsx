import { Button } from "@rebots/ui/components/button";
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
    <Button
      variant="brand"
      size="xl"
      className="not-focus-visible:sr-only focus-visible:fixed focus-visible:start-4 focus-visible:top-4 focus-visible:z-10"
      render={({ children: label, ...props }) => (
        <a {...props} href="#main">
          {label}
        </a>
      )}
    >
      Skip to the content
    </Button>
    <LandingHeader stars={stars} />
    <main id="main" className="page-grid flex-1">
      {children}
    </main>
    <LandingFooter stars={stars} tone={footerTone} />
  </div>
);
