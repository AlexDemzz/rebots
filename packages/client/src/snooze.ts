import { latestSnooze } from "@rebots/api/inbox/snooze";

import { inOneHour, nextMonday, tomorrowMorning } from "./format";

export { latestSnooze } from "@rebots/api/inbox/snooze";

const PRESETS = [
  { label: "In an hour", at: inOneHour },
  { label: "Tomorrow morning", at: tomorrowMorning },
  { label: "Monday morning", at: nextMonday },
] as const;

/**
 * The times to offer. `latest` is the last one before the deadline: undefined without a deadline,
 * null when it is too close to snooze at all.
 */
export const snoozeOptions = (expiresAt: Date | null, now: Date) => {
  const latest = expiresAt ? latestSnooze(expiresAt, now) : undefined;
  const presets = PRESETS.map(({ label, at }) => ({
    label,
    at: at(now),
  })).filter(({ at }) => latest === undefined || (latest && at < latest));
  return { presets, latest };
};
