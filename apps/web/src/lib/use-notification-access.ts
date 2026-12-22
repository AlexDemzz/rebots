import { useSyncExternalStore } from "react";

import { getDesktopBridge } from "./desktop";

export type NotificationAccess =
  | NotificationPermission
  | "unsupported"
  | "desktop-app";

const read = (): NotificationAccess => {
  if (getDesktopBridge()) {
    return "desktop-app";
  }
  return "Notification" in window ? Notification.permission : "unsupported";
};

const subscribe = (onChange: () => void) => {
  const controller = new AbortController();
  const watch = async () => {
    const status = await navigator.permissions.query({ name: "notifications" });
    status.addEventListener("change", onChange, { signal: controller.signal });
  };
  void watch();
  return () => controller.abort();
};

/** How this window may raise system notifications, kept current as the permission changes. */
export const useNotificationAccess = () =>
  useSyncExternalStore(subscribe, read, (): NotificationAccess => "default");
