import { contextBridge, ipcRenderer } from "electron";

import type { NotificationPayload } from "./bridge";

if (window.location.protocol === "file:") {
  contextBridge.exposeInMainWorld("rebotsSetup", {
    getServer: (): Promise<string | null> =>
      ipcRenderer.invoke("rebots:get-server"),
    setServer: (url: string): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("rebots:set-server", url),
  });
} else if (
  window.location.protocol === "https:" ||
  window.location.protocol === "http:"
) {
  contextBridge.exposeInMainWorld("rebotsDesktop", {
    notify: (payload: NotificationPayload): Promise<boolean> =>
      ipcRenderer.invoke("rebots:notify", payload),
    onOpenItem: (handler: (itemId: string) => void): (() => void) => {
      const listener = (_event: unknown, itemId: unknown) => {
        if (typeof itemId === "string" && itemId.length > 0) {
          handler(itemId);
        }
      };
      ipcRenderer.on("rebots:open-item", listener);
      return () => {
        ipcRenderer.removeListener("rebots:open-item", listener);
      };
    },
  });
}
