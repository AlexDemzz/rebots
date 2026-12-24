/** What the system lets the app's notifications do. "default" is a question nobody has answered yet. */
export type NotificationAccess = "granted" | "denied" | "default";

export interface NotificationPayload {
  id?: string;
  title: string;
  body?: string;
}
