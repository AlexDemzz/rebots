export interface DesktopNotificationPayload {
  id?: string;
  title: string;
  body?: string;
}

export interface OpenLoopsDesktopBridge {
  notify: (payload: DesktopNotificationPayload) => Promise<boolean>;
  onOpenItem: (handler: (itemId: string) => void) => () => void;
}

declare global {
  interface Window {
    openloopsDesktop?: OpenLoopsDesktopBridge;
  }
}

export const getDesktopBridge = (): OpenLoopsDesktopBridge | null =>
  typeof window === "undefined" ? null : (window.openloopsDesktop ?? null);
