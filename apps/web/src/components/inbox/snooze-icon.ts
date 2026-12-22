import { createLucideIcon } from "lucide-react";

/** Zz, which lucide does not have, with its stroke and as large as its X. */
export const SnoozeIcon = createLucideIcon("snooze", [
  ["path", { d: "M5.5 12H11l-5.5 6.5H11", key: "large" }],
  ["path", { d: "M14 5.5h4.5L14 10.5h4.5", key: "small" }],
]);
