import { contextBridge, ipcRenderer } from "electron";

import type { NotificationPayload } from "./bridge";

if (window.location.protocol === "file:") {
  contextBridge.exposeInMainWorld("openloopsSetup", {
    getServer: (): Promise<string | null> =>
      ipcRenderer.invoke("openloops:get-server"),
    setServer: (url: string): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("openloops:set-server", url),
  });
} else if (
  window.location.protocol === "https:" ||
  window.location.protocol === "http:"
) {
  contextBridge.exposeInMainWorld("openloopsDesktop", {
    notify: (payload: NotificationPayload): Promise<boolean> =>
      ipcRenderer.invoke("openloops:notify", payload),
    onOpenItem: (handler: (itemId: string) => void): (() => void) => {
      const listener = (_event: unknown, itemId: unknown) => {
        if (typeof itemId === "string" && itemId.length > 0) {
          handler(itemId);
        }
      };
      ipcRenderer.on("openloops:open-item", listener);
      return () => {
        ipcRenderer.removeListener("openloops:open-item", listener);
      };
    },
  });
}
