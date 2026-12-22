import { SITE_REPO_URL } from "@rebots/api/repo-stars";
import { cn } from "@rebots/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { askAboutCookies } from "@/lib/analytics";
import { DESKTOP_OSES, OS_NAMES } from "@/lib/downloads";

import { GHOST_LINK } from "./landing-header";

const FOOTER_LINK = cn(GHOST_LINK, "-mx-3 text-base font-normal");

const FooterColumn = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <nav aria-label={title}>
    <h2 className="font-heading mb-1 text-base font-semibold">{title}</h2>
    <ul>{children}</ul>
  </nav>
);

/** The links are printed on a ticket, the legal ones on its stub. */
export const LandingFooter = ({
  stars,
  tone = "paper",
}: {
  /** See LandingHeader: without a count, the GitHub link would be a 404. */
  stars: number | null;
  /** The background it continues: the page's paper, or the yellow of the download band. */
  tone?: "paper" | "brand";
}) => (
  <footer
    data-safe-bottom
    className={cn("page-grid", tone === "brand" && "bg-brand on-brand")}
  >
    <div className="flex flex-col py-8">
      {/* Asleep on the ticket's top edge: the overlap lays its shadow on the outline. */}
      <img
        src="/illustrations/footer-nap.webp"
        alt="A small robot sleeps on top of the ticket, with another ticket for a blanket."
        width={400}
        height={199}
        loading="lazy"
        decoding="async"
        className="motion-safe:animate-nap relative z-1 ms-6 -mb-1 h-auto w-40 origin-bottom md:ms-8 md:w-44"
      />
      <div className="link-ticket">
        <div className="link-ticket-main flex flex-col gap-x-10 gap-y-8 p-6 md:p-8 lg:flex-row lg:justify-between lg:pe-14">
          <p className="font-heading max-w-[16ch] text-2xl/tight font-semibold tracking-tight text-balance">
            One inbox for everything your bots are waiting on.
          </p>
          <div className="flex flex-wrap gap-x-14 gap-y-8">
            <FooterColumn title="Product">
              <li>
                <Link
                  to="/inbox"
                  search={{ view: "needs" }}
                  className={FOOTER_LINK}
                >
                  Open the inbox
                </Link>
              </li>
              <li>
                <Link to="/login" className={FOOTER_LINK}>
                  Sign in
                </Link>
              </li>
              {stars === null ? null : (
                <li>
                  <a
                    href={SITE_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={FOOTER_LINK}
                  >
                    GitHub
                  </a>
                </li>
              )}
            </FooterColumn>
            <FooterColumn title="Download">
              {DESKTOP_OSES.map((os) => (
                <li key={os}>
                  <Link
                    to="/download/$os"
                    params={{ os }}
                    className={FOOTER_LINK}
                  >
                    {OS_NAMES[os]}
                  </Link>
                </li>
              ))}
            </FooterColumn>
          </div>
        </div>
        <div className="link-ticket-stub p-6 md:p-8 md:pe-16">
          <FooterColumn title="Legal">
            <li>
              <Link to="/privacy" className={FOOTER_LINK}>
                Privacy
              </Link>
            </li>
            <li>
              <Link to="/terms" className={FOOTER_LINK}>
                Terms
              </Link>
            </li>
            <li>
              <Link
                to="/privacy"
                hash="cookies"
                className={FOOTER_LINK}
                onClick={askAboutCookies}
              >
                Cookies
              </Link>
            </li>
            <li>
              <Link to="/legal" className={FOOTER_LINK}>
                Legal notice
              </Link>
            </li>
          </FooterColumn>
        </div>
      </div>
      <div className="mt-10 flex items-center justify-between gap-6">
        <Wordmark className="text-3xl" />
        <p className="text-sm">© Re:bots</p>
      </div>
    </div>
  </footer>
);
