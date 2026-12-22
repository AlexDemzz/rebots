import { SidebarTrigger, useSidebar } from "@rebots/ui/components/sidebar";

/** Brings the sidebar back, from the start of whatever bar is at the top left once it is hidden. */
export const ShowSidebar = () => {
  const { open } = useSidebar();
  return open ? null : <SidebarTrigger className="max-md:hidden" />;
};
