import { SITE_REPO_URL } from "@rebots/api/repo-stars";
import { Button } from "@rebots/ui/components/button";
import { Link } from "@tanstack/react-router";

import { Wordmark } from "@/components/brand/wordmark";

import { DownloadPageLink } from "./get-started-actions";
import { GithubLogo } from "./github-logo";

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
    <Button
      variant="brand-ghost"
      size="xl"
      className="min-w-11"
      render={
        <a
          href={SITE_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Re:bots on GitHub, ${stars} ${stars === 1 ? "star" : "stars"}`}
        />
      }
    >
      <GithubLogo />
      <span className="tabular-nums max-sm:hidden">
        {compactCount.format(stars).toLowerCase()}
      </span>
    </Button>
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
      <Button variant="brand-ghost" size="xl" render={<Link to="/login" />}>
        Sign in
      </Button>
      <DownloadPageLink size="xl" />
    </div>
  </header>
);
