import { cn } from "@rebots/ui/lib/utils";
import type { ComponentProps } from "react";

import { MARK_PATH } from "./mark-path";
import {
  WORDMARK_LETTERS,
  WORDMARK_MARK,
  WORDMARK_VIEW_BOX,
} from "./wordmark-path";

/** The Re:bots logo, drawn as outlines. It scales with the font size: the letters are 1em. */
export const Wordmark = ({ className, ...props }: ComponentProps<"svg">) => (
  <svg
    viewBox={WORDMARK_VIEW_BOX}
    width="330"
    height="75"
    fill="currentColor"
    role="img"
    aria-label="Re:bots"
    className={cn("inline-block h-[0.749em] w-auto shrink-0", className)}
    {...props}
  >
    <path d={WORDMARK_LETTERS} />
    <path transform={WORDMARK_MARK} d={MARK_PATH} />
  </svg>
);
