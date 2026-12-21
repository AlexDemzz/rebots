export interface DesktopNotificationPayload {
  id?: string;
  title: string;
  body?: string;
}

export interface RebotsDesktopBridge {
  notify: (payload: DesktopNotificationPayload) => Promise<boolean>;
  onOpenItem: (handler: (itemId: string) => void) => () => void;
}

declare global {
  interface Window {
    rebotsDesktop?: RebotsDesktopBridge;
  }
}

export const getDesktopBridge = (): RebotsDesktopBridge | null =>
  typeof window === "undefined" ? null : (window.rebotsDesktop ?? null);
