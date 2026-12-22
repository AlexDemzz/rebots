import type { ResizablePanel } from "@rebots/ui/components/resizable";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import type { ComponentProps } from "react";

type ResizableSize = NonNullable<
  ComponentProps<typeof ResizablePanel>["defaultSize"]
>;

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

// Cookies, not localStorage: the server then draws the panes at their saved width.
const readCookie = createIsomorphicFn()
  .server((name: string) => getCookie(name))
  .client((name: string) =>
    document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${name}=`))
      ?.slice(name.length + 1)
  );

/** A pane's saved share of its group, in percent, or the size it has until it is dragged. */
export const paneSize = (
  pane: string,
  fallback: ResizableSize
): ResizableSize => {
  const size = Number(readCookie(`pane_${pane}`));
  return size > 0 && size < 100 ? size : fallback;
};

export const savePaneSize = (pane: string, size: number) =>
  window.cookieStore?.set({
    name: `pane_${pane}`,
    value: size.toFixed(2),
    expires: Date.now() + YEAR_MS,
    sameSite: "lax",
  });

/** The cookie is the one SidebarProvider writes. */
export const readSidebarOpen = () => readCookie("sidebar_state") !== "false";
