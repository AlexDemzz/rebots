import { useSidebar } from "@rebots/ui/components/sidebar";
import { cn } from "@rebots/ui/lib/utils";
import type { ReactNode } from "react";

import { MobileMenu } from "./mobile-menu";
import { GUTTERS, PaneScroller } from "./pane";
import { ShowSidebar } from "./show-sidebar";

/**
 * The top bar of a page outside the inbox: as high as the inbox's bars, and on the page's column.
 * It only leads elsewhere: what the page is and what it does are its `Heading`, in the column.
 * Where the window is too narrow for both, the column makes way for the buttons before it,
 * and the menu's icon, not the button around it, stands on the column's edge.
 */
const PageBar = ({ children }: { children?: ReactNode }) => {
  const { open } = useSidebar();
  return (
    <div
      data-slot="page-bar"
      className={cn("flex-none overflow-hidden", GUTTERS)}
    >
      <header className="grid h-12 grid-cols-[minmax(auto,1fr)_minmax(0,42rem)_minmax(0,1fr)] items-center max-md:mx-auto max-md:max-w-2xl max-md:grid-cols-[auto_minmax(0,1fr)]">
        <div
          className={cn(
            "window-bar flex items-center [--bar-inset:1rem] md:[--bar-inset:0.5rem]",
            open && "md:ps-0"
          )}
        >
          <ShowSidebar />
          <MobileMenu />
        </div>
        <div className="flex min-w-0 items-center gap-2 px-6 max-md:ps-2">
          {children}
        </div>
      </header>
    </div>
  );
};

/** A page outside the inbox: a `Heading` with an h1, then its sections, in one centred column that scrolls. */
const Page = ({ bar, children }: { bar?: ReactNode; children: ReactNode }) => (
  <>
    <PageBar>{bar}</PageBar>
    <PaneScroller className={GUTTERS}>
      <div className="@container/page mx-auto flex min-h-full max-w-2xl flex-col gap-8 px-6 pt-3 pb-12">
        {children}
      </div>
    </PaneScroller>
  </>
);

export { Page, PageBar };
