import type { ReactNode } from "react";

import { FunkyHeadline } from "@/components/brand/funky-headline";
import type { FunkyLine } from "@/components/brand/funky-letters";

import { LandingShell } from "./landing-shell";

/** A marketing page that is one column of text under its headline. */
export const ProsePage = ({
  lines,
  stars,
  children,
}: {
  lines: readonly FunkyLine[];
  stars: number | null;
  children: ReactNode;
}) => (
  <LandingShell stars={stars}>
    <div className="flex flex-col gap-10 pt-8 pb-(--section-space)">
      <div className="@container">
        <FunkyHeadline as="h1" className="text-8xl" lines={lines} />
      </div>
      <div className="flex max-w-[65ch] flex-col gap-10 text-base/relaxed">
        {children}
      </div>
    </div>
  </LandingShell>
);
