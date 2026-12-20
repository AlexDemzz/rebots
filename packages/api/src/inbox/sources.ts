import type { InboxDatabase } from "@openloops/db";
import type { ReplyAuthFormat } from "@openloops/db/inbox-types";
import {
  oauthAccessToken,
  oauthConsent,
  oauthRefreshToken,
  session,
} from "@openloops/db/schema/auth";
import { source } from "@openloops/db/schema/inbox";
import { and, eq } from "drizzle-orm";

import { encryptSecret, newId } from "./crypto";
import { InboxError } from "./errors";
import type { SourceRow } from "./items";

const LAST_SEEN_THROTTLE_MS = 60 * 1000;

export const createSource = async (
  db: InboxDatabase,
  userId: string,
  name: string
) => {
  const [created] = await db
    .insert(source)
    .values({ id: newId("src"), userId, name })
    .returning();
  if (!created) {
    throw new InboxError("conflict", "Could not create the source");
  }
  return created;
};

export const updateSourceReply = async (
  db: InboxDatabase,
  input: {
    userId: string;
    sourceId: string;
    replyUrl: string | null;
    replyAuth: ReplyAuthFormat;
    replySecret: string | null | undefined;
    masterSecret: string;
  }
) => {
  const secretPatch =
    input.replySecret === undefined
      ? {}
      : {
          replySecret: input.replySecret
            ? await encryptSecret(input.replySecret, input.masterSecret)
            : null,
        };
  const [updated] = await db
    .update(source)
    .set({
      replyUrl: input.replyUrl,
      replyAuth: input.replyAuth,
      replyDisabledAt: null,
      replyDisabledReason: null,
      ...secretPatch,
    })
    .where(and(eq(source.id, input.sourceId), eq(source.userId, input.userId)))
    .returning();
  if (!updated) {
    throw new InboxError("not_found", "Source not found");
  }
  return updated;
};

// The consent page stores the picked source on the session; Better Auth reads
// it from there as the consent reference and puts it in the tokens.
export const grantSourceToSession = (
  db: InboxDatabase,
  sessionId: string,
  sourceId: string
) =>
  db
    .update(session)
    .set({ oauthSourceId: sourceId })
    .where(eq(session.id, sessionId));

// Revokes the source's grants first, so its agents go back through consent
// instead of being handed a token for a source that no longer exists.
export const deleteSource = async (db: InboxDatabase, sourceId: string) => {
  await db
    .update(session)
    .set({ oauthSourceId: null })
    .where(eq(session.oauthSourceId, sourceId));
  await db
    .delete(oauthAccessToken)
    .where(eq(oauthAccessToken.referenceId, sourceId));
  await db
    .delete(oauthRefreshToken)
    .where(eq(oauthRefreshToken.referenceId, sourceId));
  await db.delete(oauthConsent).where(eq(oauthConsent.referenceId, sourceId));
  await db.delete(source).where(eq(source.id, sourceId));
};

const recordCall = async (db: InboxDatabase, row: SourceRow, now: Date) => {
  if (
    !row.lastSeenAt ||
    now.getTime() - row.lastSeenAt.getTime() > LAST_SEEN_THROTTLE_MS
  ) {
    await db
      .update(source)
      .set({ lastSeenAt: now })
      .where(eq(source.id, row.id));
  }
  return row;
};

// An OAuth grant names its user and the source the owner picked on consent.
export const authenticateGrant = async (
  db: InboxDatabase,
  grant: { userId: unknown; sourceId: unknown },
  now: Date
) => {
  const [row] =
    typeof grant.userId === "string" && typeof grant.sourceId === "string"
      ? await db
          .select()
          .from(source)
          .where(
            and(eq(source.id, grant.sourceId), eq(source.userId, grant.userId))
          )
          .limit(1)
      : [];
  if (!row) {
    throw new InboxError("unauthorized", "This grant has no source", {
      hint: "Connect again and pick a source on the consent page.",
    });
  }
  return recordCall(db, row, now);
};
