import { cn } from "@rebots/ui/lib/utils";
import type { ComponentProps } from "react";

import { Mark } from "./mark";

export const Wordmark = ({ className, ...props }: ComponentProps<"span">) => (
  <span
    className={cn(
      "font-heading tracking-wordmark inline-block leading-none font-normal whitespace-nowrap",
      className
    )}
    {...props}
  >
    <span className="sr-only">Re:bots</span>
    {/* The mark stands for the colon, so the drawn name is kept away from screen readers and the clipboard. */}
    <span aria-hidden className="select-none">
      re
      <Mark className="ms-[0.06em] me-[0.02em] inline-block h-[0.51em] w-auto align-[-0.01em]" />
      bots
    </span>
  </span>
);
