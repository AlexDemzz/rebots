import { getRequestHeader } from "@tanstack/react-start/server";

/** Whether the desktop app asks. It opens other sites in the browser, so what starts at Google or
 * Apple would end there and not in its window. */
export const isDesktopRequest = () =>
  getRequestHeader("user-agent")?.includes("Electron/") ?? false;
