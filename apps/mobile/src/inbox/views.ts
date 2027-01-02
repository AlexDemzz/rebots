import type { InboxView } from "@rebots/client/types";

/** The inbox, then where its items go. In the order of the menu, as in the web's sidebar. */
export const VIEWS = [
  { view: "needs", label: "Inbox", icon: "inbox", symbol: "tray" },
  { view: "snoozed", label: "Snoozed", icon: "snooze", symbol: "moon.zzz" },
  {
    view: "waiting",
    label: "Waiting on bots",
    icon: "waiting",
    symbol: "hourglass",
  },
  { view: "done", label: "Done", icon: "done", symbol: "checkmark.circle" },
] as const satisfies {
  view: InboxView;
  label: string;
  icon: string;
  symbol: string;
}[];
