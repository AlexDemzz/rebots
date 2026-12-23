import type { InboxView } from "@rebots/client/types";
import { CheckCheckIcon, HourglassIcon, InboxIcon } from "lucide-react";

import { SnoozeIcon } from "./snooze-icon";

/** The inbox's views, in the order of their tabs. */
export const VIEWS = [
  { view: "needs", label: "Needs you", short: "Needs you", icon: InboxIcon },
  { view: "snoozed", label: "Snoozed", short: "Snoozed", icon: SnoozeIcon },
  {
    view: "waiting",
    label: "Waiting on bots",
    short: "Waiting",
    icon: HourglassIcon,
  },
  { view: "done", label: "Done", short: "Done", icon: CheckCheckIcon },
] as const;

/** What is done only piles up: its total asks nothing of anyone, so it is not shown. */
export const shownCount = (
  counts: Record<InboxView, number> | undefined,
  view: InboxView
) => (view === "done" ? undefined : counts?.[view]);
