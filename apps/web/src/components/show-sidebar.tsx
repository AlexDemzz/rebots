import { SidebarTrigger, useSidebar } from "@rebots/ui/components/sidebar";

/** Brings the sidebar back, from the start of whatever bar is at the top left once it is hidden. */
export const ShowSidebar = () => {
  const { open } = useSidebar();
  return open ? null : <SidebarTrigger className="-ms-1.5 max-md:hidden" />;
};

/** The bar that holds it on pages without a header of their own. */
export const ShowSidebarBar = () => {
  const { open } = useSidebar();
  return open ? null : (
    <div className="window-bar bg-background sticky top-0 z-10 flex min-h-11 items-center max-md:hidden">
      <ShowSidebar />
    </div>
  );
};
