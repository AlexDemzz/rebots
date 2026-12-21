import { SITE_REPO_URL } from "@rebots/api/repo-stars";
import { cn } from "@rebots/ui/lib/utils";
import { Link } from "@tanstack/react-router";

import { Wordmark } from "@/components/brand/wordmark";

import { PrimaryAction } from "./get-started-actions";
import { GithubLogo } from "./github-logo";

export const GHOST_LINK =
  "outline-ink fine-hover:bg-brand inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium outline-offset-2 focus-visible:outline-2 motion-safe:transition-colors";

// GitHub's own style: 1k, 12.3k.
const compactCount = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

// No count means GitHub can't be read, as for a private repo: the link would be a 404.
const GithubStars = ({ stars }: { stars: number | null }) => {
  if (stars === null) {
    return null;
  }

  return (
    <a
      href={SITE_REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Re:bots on GitHub, ${stars} ${stars === 1 ? "star" : "stars"}`}
      className={cn(GHOST_LINK, "min-w-11 justify-center")}
    >
      <GithubLogo className="size-4.5 flex-none" />
      <span className="tabular-nums max-sm:hidden">
        {compactCount.format(stars).toLowerCase()}
      </span>
    </a>
  );
};

export const LandingHeader = ({
  stars,
}: {
  /** The repo's star count, or null while GitHub can't be read. */
  stars: number | null;
}) => (
  <header className="page-grid">
    <div className="flex items-center gap-x-1 py-4 sm:gap-x-2">
      <Link
        to="/"
        aria-label="Re:bots, home"
        className="outline-ink me-auto rounded-md outline-offset-4 focus-visible:outline-2"
      >
        <Wordmark className="text-2xl" />
      </Link>
      <GithubStars stars={stars} />
      <Link to="/login" className={GHOST_LINK}>
        Sign in
      </Link>
      <PrimaryAction size="compact">
        <span className="lg:hidden">Download</span>
        <span className="max-lg:hidden">Download for macOS</span>
      </PrimaryAction>
    </div>
  </header>
);
