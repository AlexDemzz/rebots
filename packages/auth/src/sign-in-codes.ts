import type { InboxDatabase } from "@rebots/db";
import { verification } from "@rebots/db/schema/auth";
import { makeSignature } from "better-auth/crypto";
import { and, count, eq, gt } from "drizzle-orm";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_SENDS = 5;

/** Remembers that this browser has signed in to an address, for six months. */
export const KNOWN_BROWSER_COOKIE = "known_browser";
export const KNOWN_BROWSER_SECONDS = 180 * 24 * 60 * 60;

export const knownBrowserToken = (secret: string, email: string) =>
  makeSignature(`known-browser:${email}`, secret);

/**
 * Counts a code sent to an address, whoever asks for it, and says whether it may leave. A
 * browser that has signed in to the address has a count of its own: strangers who use up the
 * shared one don't keep its owner out.
 */
export const claimCodeSend = async (
  database: InboxDatabase,
  { email, isKnownBrowser }: { email: string; isKnownBrowser: boolean }
) => {
  const identifier = `sign-in-sends-${isKnownBrowser ? "known" : "any"}-${email}`;
  const id = crypto.randomUUID();
  const now = Date.now();
  // Written before it is counted, so requests sent together can't all pass.
  await database.insert(verification).values({
    id,
    identifier,
    value: "",
    expiresAt: new Date(now + WINDOW_MS),
  });
  const [sends] = await database
    .select({ value: count() })
    .from(verification)
    .where(
      and(
        eq(verification.identifier, identifier),
        gt(verification.expiresAt, new Date(now))
      )
    );
  if ((sends?.value ?? 0) <= MAX_SENDS) {
    return true;
  }
  // A refused request must not make the wait longer.
  await database.delete(verification).where(eq(verification.id, id));
  return false;
};
