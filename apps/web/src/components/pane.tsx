import { cn } from "@rebots/ui/lib/utils";
import type { ComponentProps, ReactNode } from "react";

/** The name of a pane, in its bar. */
export const PaneTitle = ({ children }: { children: ReactNode }) => (
  <h1 className="text-foreground truncate text-sm font-medium">{children}</h1>
);

/** Give it to what stands above a centred column too, so a visible scrollbar never moves one off the other. */
export const GUTTERS =
  "[scrollbar-gutter:stable_both-edges] [scrollbar-width:thin]";

/** A pane that scrolls alone, and fades where there is more. `relative` keeps the charts' hidden text from lengthening the page. */
export const PaneScroller = ({
  className,
  ...props
}: ComponentProps<"div">) => (
  <div
    data-slot="pane-scroller"
    className={cn(
      "scroll-fade-y relative min-h-0 flex-1 scroll-py-10 [scrollbar-width:thin] overflow-y-auto overscroll-contain [--scroll-fade-reveal:2rem] [--scroll-fade-size:2rem]",
      className
    )}
    {...props}
  />
);
