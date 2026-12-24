import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { promisify } from "node:util";

import { app, shell } from "electron";

import type { NotificationAccess } from "./bridge";

/** The `appId` of the builds, under which the systems keep the app's notification settings. */
export const APP_ID = "app.rebots.desktop";

const SETTINGS_PAGES: Partial<Record<NodeJS.Platform, string>> = {
  darwin: `x-apple.systempreferences:com.apple.Notifications-Settings.extension?id=${APP_ID}`,
  win32: "ms-settings:notifications",
};

interface MacNotifications {
  getNotificationAccess: () => NotificationAccess | null;
}

const readOnMac = () => {
  const file = path.join(app.getAppPath(), "dist", "notification-access.node");
  const native: MacNotifications = createRequire(file)(file);
  return native.getNotificationAccess();
};

const WINDOWS_SCRIPT = `
$ErrorActionPreference = 'Stop'
[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null
[string][Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('${APP_ID}').Setting
`;

const readOnWindows = async (): Promise<NotificationAccess | null> => {
  const { stdout } = await promisify(execFile)(
    path.join(
      process.env.SystemRoot ?? String.raw`C:\Windows`,
      String.raw`System32\WindowsPowerShell\v1.0\powershell.exe`
    ),
    ["-NoProfile", "-NonInteractive", "-Command", WINDOWS_SCRIPT],
    { timeout: 10_000, windowsHide: true }
  );
  const setting = stdout.trim();
  if (setting === "Enabled") {
    return "granted";
  }
  return setting.startsWith("Disabled") ? "denied" : null;
};

/** Null when the system can't tell: Linux has no such setting, and Windows knows an app from its first notification on. */
export const getNotificationAccess =
  async (): Promise<NotificationAccess | null> => {
    try {
      if (process.platform === "darwin") {
        return readOnMac();
      }
      return process.platform === "win32" ? await readOnWindows() : null;
    } catch (error) {
      console.error("Notification settings unreadable", error);
      return null;
    }
  };

export const openNotificationSettings = async () => {
  const page = SETTINGS_PAGES[process.platform];
  if (page) {
    await shell.openExternal(page);
  }
};
