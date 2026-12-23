import type { InboxDatabase } from "@rebots/db";
import {
  deviceCode,
  rateLimit,
  session,
  verification,
} from "@rebots/db/schema/auth";
import { lte } from "drizzle-orm";

// Far past the longest rate-limit window, a minute.
const COUNTER_RETENTION_MS = 24 * 60 * 60 * 1000;

/**
 * Erases what sign-ins leave behind once it is of no use: ended sessions with their IP
 * address, expired codes and old counters. Agents keep their access: their refresh tokens
 * carry offline_access, which outlives the session they were granted in.
 */
export const purgeSignInRecords = async (db: InboxDatabase, now: Date) => {
  const sessions = await db
    .delete(session)
    .where(lte(session.expiresAt, now))
    .returning({ id: session.id });
  const codes = await db
    .delete(verification)
    .where(lte(verification.expiresAt, now))
    .returning({ id: verification.id });
  const requests = await db
    .delete(deviceCode)
    .where(lte(deviceCode.expiresAt, now))
    .returning({ id: deviceCode.id });
  const counters = await db
    .delete(rateLimit)
    .where(lte(rateLimit.lastRequest, now.getTime() - COUNTER_RETENTION_MS))
    .returning({ id: rateLimit.id });
  return sessions.length + codes.length + requests.length + counters.length;
};
