export interface DesktopNotificationPayload {
  id?: string;
  title: string;
  body?: string;
}

export interface RebotsDesktopBridge {
  /** The app's own. Versions up to 0.3.1 don't have it. */
  version?: string;
  notify: (payload: DesktopNotificationPayload) => Promise<boolean>;
  /** Null when the system can't tell. Versions up to 0.3.1 have neither of these two. */
  getNotificationAccess?: () => Promise<NotificationPermission | null>;
  openNotificationSettings?: () => Promise<void>;
  onOpenItem: (handler: (itemId: string) => void) => () => void;
  /** The version that is downloaded and waits for a restart. Versions of the app before 0.3.0 have none of these three. */
  getUpdate?: () => Promise<string | null>;
  onUpdateReady?: (handler: (version: string) => void) => () => void;
  installUpdate?: () => Promise<void>;
  /** Whether the app may report its own crashes. Versions up to 0.3.2 report none. */
  setCrashReports?: (isOn: boolean) => Promise<void>;
}

declare global {
  interface Window {
    rebotsDesktop?: RebotsDesktopBridge;
  }
}

/** The app's window hands every new window to the system's browser. */
export const openBrowser = (url: string) =>
  window.open(url, "_blank", "noopener");

export const getDesktopBridge = (): RebotsDesktopBridge | null =>
  typeof window === "undefined" ? null : (window.rebotsDesktop ?? null);
