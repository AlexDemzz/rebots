import { SITE_REPO_URL } from "@rebots/api/repo-stars";
import { Button } from "@rebots/ui/components/button";
import { Link } from "@tanstack/react-router";

import { Wordmark } from "@/components/brand/wordmark";

import { DownloadPageLink } from "./get-started-actions";
import { GithubLogo } from "./github-logo";

// The count itself is still too low to show. Without one, GitHub can't be read, as for a private
// repo: the link would be a 404.
const GithubRepoLink = ({ stars }: { stars: number | null }) => {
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
          aria-label="Re:bots repo on GitHub"
        />
      }
    >
      <GithubLogo />
      <span className="max-sm:hidden">Repo</span>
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
      <GithubRepoLink stars={stars} />
      <Button variant="brand-ghost" size="xl" render={<Link to="/login" />}>
        Sign in
      </Button>
      <DownloadPageLink size="xl" />
    </div>
  </header>
);
