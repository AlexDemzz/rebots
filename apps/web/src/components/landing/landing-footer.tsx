import { SITE_REPO_URL } from "@rebots/api/repo-stars";
import { INSTALL_PATH } from "@rebots/client/install";
import { Button } from "@rebots/ui/components/button";
import { Card, CardContent, CardFooter } from "@rebots/ui/components/card";
import { cn } from "@rebots/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { askAboutCookies } from "@/lib/analytics";
import { DESKTOP_OSES, OS_NAMES } from "@/lib/downloads";

const FooterLink = (
  props: Pick<ComponentProps<typeof Button>, "render" | "onClick" | "children">
) => <Button variant="brand-ghost" size="2xl" className="-mx-3" {...props} />;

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
      <Card variant="ticket">
        <CardContent>
          <div className="flex flex-col gap-x-10 gap-y-8 lg:flex-row lg:justify-between lg:pe-6">
            <p className="font-heading max-w-[16ch] text-2xl/tight font-semibold tracking-tight text-balance">
              One inbox for everything your bots are waiting on.
            </p>
            <div className="flex flex-wrap gap-x-14 gap-y-8">
              <FooterColumn title="Product">
                <li>
                  <FooterLink
                    render={<Link to="/inbox" search={{ view: "needs" }} />}
                  >
                    Open the inbox
                  </FooterLink>
                </li>
                <li>
                  <FooterLink render={<Link to="/connect" />}>
                    Connect your agents
                  </FooterLink>
                </li>
                <li>
                  <FooterLink
                    render={({ children, ...props }) => (
                      <a {...props} href={INSTALL_PATH}>
                        {children}
                      </a>
                    )}
                  >
                    Install steps for bots
                  </FooterLink>
                </li>
                <li>
                  <FooterLink render={<Link to="/login" />}>Sign in</FooterLink>
                </li>
              </FooterColumn>
              <FooterColumn title="Download">
                {DESKTOP_OSES.map((os) => (
                  <li key={os}>
                    <FooterLink
                      render={<Link to="/download/$os" params={{ os }} />}
                    >
                      {OS_NAMES[os]}
                    </FooterLink>
                  </li>
                ))}
              </FooterColumn>
              <FooterColumn title="Re:bots">
                <li>
                  <FooterLink render={<Link to="/about" />}>About</FooterLink>
                </li>
                <li>
                  <FooterLink render={<Link to="/contact" />}>
                    Contact
                  </FooterLink>
                </li>
                {stars === null ? null : (
                  <li>
                    <FooterLink
                      render={({ children, ...props }) => (
                        <a
                          {...props}
                          href={SITE_REPO_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {children}
                        </a>
                      )}
                    >
                      GitHub
                    </FooterLink>
                  </li>
                )}
              </FooterColumn>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <div className="md:pe-8">
            <FooterColumn title="Legal">
              <li>
                <FooterLink render={<Link to="/privacy" />}>Privacy</FooterLink>
              </li>
              <li>
                <FooterLink render={<Link to="/terms" />}>Terms</FooterLink>
              </li>
              <li>
                <FooterLink
                  render={<Link to="/privacy" hash="cookies" />}
                  onClick={askAboutCookies}
                >
                  Cookies
                </FooterLink>
              </li>
              <li>
                <FooterLink render={<Link to="/legal" />}>
                  Legal notice
                </FooterLink>
              </li>
            </FooterColumn>
          </div>
        </CardFooter>
      </Card>
      <div className="mt-10 flex items-center justify-between gap-6">
        <Wordmark className="text-3xl" />
        <p className="text-sm">© Re:bots</p>
      </div>
    </div>
  </footer>
);
