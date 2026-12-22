import type { ReactNode } from "react";

import { FunkyHeadline } from "@/components/brand/funky-headline";
import type { FunkyLine } from "@/components/brand/funky-letters";
import { LEGAL_UPDATED_ON, PUBLISHER } from "@/lib/publisher";

import { LandingShell } from "./landing-shell";

export const ContactLink = () => (
  <a
    href={`mailto:${PUBLISHER.email}`}
    className="underline underline-offset-4"
  >
    {PUBLISHER.email}
  </a>
);

export const LegalSection = ({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: ReactNode;
}) => (
  <section id={id} className="flex scroll-mt-6 flex-col gap-3">
    <h2 className="font-heading text-2xl/tight font-semibold tracking-tight">
      {title}
    </h2>
    {children}
  </section>
);

export const LegalList = ({ children }: { children: ReactNode }) => (
  <ul className="flex list-disc flex-col gap-2 ps-5">{children}</ul>
);

export const LegalPage = ({
  lines,
  intro,
  stars,
  children,
}: {
  lines: readonly FunkyLine[];
  intro: ReactNode;
  stars: number | null;
  children: ReactNode;
}) => (
  <LandingShell stars={stars}>
    <div className="flex flex-col gap-10 pt-8 pb-(--section-space)">
      <div className="@container">
        <FunkyHeadline as="h1" className="text-8xl" lines={lines} />
      </div>
      <div className="flex max-w-[65ch] flex-col gap-10 text-base/relaxed">
        <div className="flex flex-col gap-3">
          <p className="text-lg/relaxed">{intro}</p>
          <p className="text-muted-foreground text-sm">
            Last updated {LEGAL_UPDATED_ON}
          </p>
        </div>
        {children}
      </div>
    </div>
  </LandingShell>
);
