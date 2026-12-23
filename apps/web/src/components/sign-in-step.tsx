import { Card } from "@rebots/ui/components/card";
import type { ReactNode } from "react";

import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { spacedCode } from "@/lib/device-code";

// The button that led here is gone, so the focus moves to what replaced it.
const focus = (title: HTMLHeadingElement | null) => title?.focus();

/** What a step of the sign-in is about. It says so to a screen reader as it appears. */
export const StepHeading = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <Heading>
    <HeadingTitle ref={focus} as="h1" tabIndex={-1} className="outline-none">
      {title}
    </HeadingTitle>
    <HeadingDescription className="text-pretty">{children}</HeadingDescription>
  </Heading>
);

/** The code that the app and the browser both show, large enough to compare at a glance. */
export const MatchingCode = ({ code }: { code: string }) => (
  <Card size="sm" className="items-center">
    <strong className="font-heading text-2xl font-semibold tracking-widest">
      {spacedCode(code)}
    </strong>
  </Card>
);
