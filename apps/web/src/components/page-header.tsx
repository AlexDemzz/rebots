import { useSidebar } from "@rebots/ui/components/sidebar";
import { cn } from "@rebots/ui/lib/utils";
import type { ReactNode } from "react";

import { MobileMenu } from "./mobile-menu";
import { GUTTERS } from "./pane";
import { ShowSidebar } from "./show-sidebar";

/**
 * The top bar of a page outside the inbox: as high as the inbox's bars, and on the page's column.
 * Where the window is too narrow for both, the column makes way for the buttons before it,
 * and the menu's icon, not the button around it, stands on the column's edge.
 */
export const PageHeader = ({ children }: { children: ReactNode }) => {
  const { open } = useSidebar();
  return (
    <div
      data-slot="page-header"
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

export const PageTitle = ({ children }: { children: ReactNode }) => (
  <h1 className="text-foreground truncate text-sm font-medium">{children}</h1>
);
