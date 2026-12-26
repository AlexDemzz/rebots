import type { ReactNode } from "react";

import type { FunkyLine } from "@/components/brand/funky-letters";
import { LEGAL_UPDATED_ON, PUBLISHER } from "@/lib/publisher";

import { ProsePage } from "./prose-page";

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

export const LegalSteps = ({ children }: { children: ReactNode }) => (
  <ol className="flex list-decimal flex-col gap-4 ps-5">{children}</ol>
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
  <ProsePage lines={lines} stars={stars}>
    <div className="flex flex-col gap-3">
      <p className="text-lg/relaxed">{intro}</p>
      <p className="text-muted-foreground text-sm">
        Last updated {LEGAL_UPDATED_ON}
      </p>
    </div>
    {children}
  </ProsePage>
);
