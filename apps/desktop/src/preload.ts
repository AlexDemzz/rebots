import { contextBridge, ipcRenderer } from "electron";

import type { NotificationAccess, NotificationPayload } from "./bridge";

// Given by main.ts: a sandboxed preload can't ask Electron for it.
const VERSION_ARGUMENT = "--rebots-version=";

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
    version: process.argv
      .find((argument) => argument.startsWith(VERSION_ARGUMENT))
      ?.slice(VERSION_ARGUMENT.length),
    notify: (payload: NotificationPayload): Promise<boolean> =>
      ipcRenderer.invoke("rebots:notify", payload),
    getNotificationAccess: (): Promise<NotificationAccess | null> =>
      ipcRenderer.invoke("rebots:get-notification-access"),
    openNotificationSettings: (): Promise<void> =>
      ipcRenderer.invoke("rebots:open-notification-settings"),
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
    getUpdate: (): Promise<string | null> =>
      ipcRenderer.invoke("rebots:get-update"),
    onUpdateReady: (handler: (version: string) => void): (() => void) => {
      const listener = (_event: unknown, version: unknown) => {
        if (typeof version === "string") {
          handler(version);
        }
      };
      ipcRenderer.on("rebots:update-ready", listener);
      return () => {
        ipcRenderer.removeListener("rebots:update-ready", listener);
      };
    },
    installUpdate: (): Promise<void> =>
      ipcRenderer.invoke("rebots:install-update"),
    setCrashReports: (isOn: boolean): Promise<void> =>
      ipcRenderer.invoke("rebots:set-crash-reports", isOn),
  });
}
