import { Button } from "@rebots/ui/components/button";
import type { ComponentProps } from "react";

import { MOBILE_OS_NAMES } from "@/lib/downloads";
import type { MobileBeta, MobileOs } from "@/lib/downloads";

const NewTabLink = ({ children, ...props }: ComponentProps<"a">) => (
  <a target="_blank" rel="noreferrer" {...props}>
    {children}
  </a>
);

const BetaLink = ({ href, children }: { href: string; children: string }) => (
  <Button variant="brand-outline" size="xl" render={<NewTabLink href={href} />}>
    {children}
  </Button>
);

/** What a tester presses to get a phone app, in order. */
export const BetaLinks = ({ os, beta }: { os: MobileOs; beta: MobileBeta }) =>
  beta.group ? (
    <ol className="flex flex-wrap gap-3">
      <li>
        <BetaLink href={beta.group}>1. Join the group</BetaLink>
      </li>
      <li>
        <BetaLink href={beta.url}>2. Get the app</BetaLink>
      </li>
    </ol>
  ) : (
    <BetaLink
      href={beta.url}
    >{`Join the ${MOBILE_OS_NAMES[os]} beta`}</BetaLink>
  );
