import {
  CheckCheckIcon,
  ClockIcon,
  HourglassIcon,
  InboxIcon,
} from "lucide-react";

/** The inbox's views, in sidebar order. */
export const VIEWS = [
  { view: "needs", label: "Needs you", short: "Needs you", icon: InboxIcon },
  { view: "snoozed", label: "Snoozed", short: "Snoozed", icon: ClockIcon },
  {
    view: "waiting",
    label: "Waiting on bots",
    short: "Waiting",
    icon: HourglassIcon,
  },
  { view: "done", label: "Done", short: "Done", icon: CheckCheckIcon },
] as const;
