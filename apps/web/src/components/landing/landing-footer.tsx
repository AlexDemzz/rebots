import { Link } from "@tanstack/react-router";

import { Wordmark } from "@/components/brand/wordmark";
import { DESKTOP_OSES, OS_NAMES } from "@/lib/downloads";

import { GHOST_LINK } from "./landing-header";

const FOOTER_LINK = GHOST_LINK;

export const LandingFooter = () => (
  <footer className="page-grid">
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-8 text-sm">
      <Wordmark className="text-xl" />
      <p className="text-muted-foreground me-auto">
        One inbox for everything your bots are waiting on.
      </p>
      <nav aria-label="Footer" className="-mx-3 flex flex-wrap gap-x-2">
        {DESKTOP_OSES.map((os) => (
          <Link
            key={os}
            to="/download/$os"
            params={{ os }}
            className={FOOTER_LINK}
          >
            {OS_NAMES[os]}
          </Link>
        ))}
        <Link to="/login" className={FOOTER_LINK}>
          Sign in
        </Link>
        <Link to="/inbox" search={{ view: "needs" }} className={FOOTER_LINK}>
          Open the inbox
        </Link>
      </nav>
    </div>
  </footer>
);
