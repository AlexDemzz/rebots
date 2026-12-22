const MINUTE = 60_000;
const LEAD_MS = 15 * MINUTE;
// The job that wakes asks runs every minute. With less than this, one run could wake an ask and settle it.
const SHORTEST_LEAD_MS = 2 * MINUTE;

/**
 * The latest an ask can sleep and still be answered: 15 minutes before its deadline, or half
 * the time left when that is less. Null when the deadline is too close to snooze it at all.
 */
export const latestSnooze = (expiresAt: Date, now: Date): Date | null => {
  const lead = Math.min(LEAD_MS, (expiresAt.getTime() - now.getTime()) / 2);
  return lead < SHORTEST_LEAD_MS ? null : new Date(expiresAt.getTime() - lead);
};
