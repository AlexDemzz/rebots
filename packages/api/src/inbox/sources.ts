import type { InboxDatabase } from "@rebots/db";
import type {
  ReplyAuthFormat,
  SourceIdentity,
  SourceLogo,
} from "@rebots/db/inbox-types";
import {
  oauthAccessToken,
  oauthConsent,
  oauthRefreshToken,
} from "@rebots/db/schema/auth";
import { source } from "@rebots/db/schema/inbox";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";

import { encryptSecret, newId } from "./crypto";
import { InboxError } from "./errors";
import type { SourceRow } from "./items";
import { assertOutboundUrl } from "./outbound-url";
import { isSigningSecret } from "./signing";

const LAST_SEEN_THROTTLE_MS = 60 * 1000;
export const MAX_SOURCES = 50;

const grantSchema = z.object({
  userId: z.string(),
  sourceId: z.string(),
  clientId: z.string(),
});

export const createSource = async (
  db: InboxDatabase,
  userId: string,
  name: string,
  logo: SourceLogo | null = null
) => {
  const [held] = await db
    .select({ value: count() })
    .from(source)
    .where(eq(source.userId, userId));
  if ((held?.value ?? 0) >= MAX_SOURCES) {
    throw new InboxError(
      "quota_exceeded",
      `An account holds ${MAX_SOURCES} sources at most. Disconnect one first.`
    );
  }
  const [created] = await db
    .insert(source)
    .values({ id: newId("src"), userId, name, logo })
    .returning();
  if (!created) {
    throw new InboxError("conflict", "Could not create the source");
  }
  return created;
};

export const updateSourceIdentity = async (
  db: InboxDatabase,
  input: SourceIdentity & { userId: string; sourceId: string }
) => {
  const [updated] = await db
    .update(source)
    .set({ name: input.name, logo: input.logo })
    .where(and(eq(source.id, input.sourceId), eq(source.userId, input.userId)))
    .returning();
  if (!updated) {
    throw new InboxError("not_found", "Source not found");
  }
  return updated;
};

// A saved secret is never shown again, so it must not leave by another way: it only goes to
// the address and in the form it was entered for.
const replySecretFor = async (
  current: SourceRow,
  input: {
    replyUrl: string | null;
    replyAuth: ReplyAuthFormat;
    replySecret?: string | null;
    masterSecret: string;
  }
) => {
  if (!input.replyUrl || input.replyAuth === "none") {
    return null;
  }
  if (input.replySecret) {
    if (
      input.replyAuth === "standard-webhooks" &&
      !isSigningSecret(input.replySecret)
    ) {
      throw new InboxError(
        "invalid_request",
        "That signing secret is incomplete. Copy it again, from whsec_ to the end."
      );
    }
    return await encryptSecret(input.replySecret, input.masterSecret);
  }
  if (
    !current.replySecret ||
    current.replyUrl !== input.replyUrl ||
    current.replyAuth !== input.replyAuth
  ) {
    throw new InboxError(
      "invalid_request",
      "Enter the secret again: the address or the check changed"
    );
  }
  return current.replySecret;
};

export const updateSourceReply = async (
  db: InboxDatabase,
  input: {
    userId: string;
    sourceId: string;
    replyUrl: string | null;
    replyAuth: ReplyAuthFormat;
    /** Left out to keep the one that is saved. */
    replySecret?: string | null;
    masterSecret: string;
    baseUrl: string;
  }
) => {
  if (input.replyUrl) {
    assertOutboundUrl(input.replyUrl, input.baseUrl);
  }
  const owned = and(
    eq(source.id, input.sourceId),
    eq(source.userId, input.userId)
  );
  const [current] = await db.select().from(source).where(owned).limit(1);
  if (!current) {
    throw new InboxError("not_found", "Source not found");
  }
  const [updated] = await db
    .update(source)
    .set({
      replyUrl: input.replyUrl,
      replyAuth: input.replyAuth,
      replySecret: await replySecretFor(current, input),
      replyDisabledAt: null,
      replyDisabledReason: null,
    })
    .where(owned)
    .returning();
  if (!updated) {
    throw new InboxError("not_found", "Source not found");
  }
  return updated;
};

// Revokes the source's grants first, so its agents go back through consent
// instead of being handed a token for a source that no longer exists.
export const deleteSource = async (db: InboxDatabase, sourceId: string) => {
  await db
    .delete(oauthAccessToken)
    .where(eq(oauthAccessToken.referenceId, sourceId));
  await db
    .delete(oauthRefreshToken)
    .where(eq(oauthRefreshToken.referenceId, sourceId));
  await db.delete(oauthConsent).where(eq(oauthConsent.referenceId, sourceId));
  await db.delete(source).where(eq(source.id, sourceId));
};

/** Notes a call at most once a minute, and always the first one after an agent was let in. */
const recordCall = async (
  db: InboxDatabase,
  row: SourceRow,
  { allowedAt, now }: { allowedAt: Date | null; now: Date }
) => {
  if (
    !row.lastSeenAt ||
    (allowedAt && row.lastSeenAt <= allowedAt) ||
    now.getTime() - row.lastSeenAt.getTime() > LAST_SEEN_THROTTLE_MS
  ) {
    await db
      .update(source)
      .set({ lastSeenAt: now })
      .where(eq(source.id, row.id));
  }
  return row;
};

export const recordAnswersCheck = (
  db: InboxDatabase,
  sourceId: string,
  now: Date
) =>
  db
    .update(source)
    .set({ answersCheckedAt: now })
    .where(eq(source.id, sourceId));

// An OAuth grant names its user, its agent and the source the owner picked on consent. The
// consent itself is read each time: without it, a disconnected agent would stay in until its
// access token runs out.
export const authenticateGrant = async (
  db: InboxDatabase,
  grant: { userId: unknown; sourceId: unknown; clientId: unknown },
  now: Date
) => {
  const parsed = grantSchema.safeParse(grant);
  const [row] = parsed.success
    ? await db
        .select({ source, allowedAt: oauthConsent.updatedAt })
        .from(source)
        .innerJoin(
          oauthConsent,
          and(
            eq(oauthConsent.referenceId, source.id),
            eq(oauthConsent.userId, source.userId),
            eq(oauthConsent.clientId, parsed.data.clientId)
          )
        )
        .where(
          and(
            eq(source.id, parsed.data.sourceId),
            eq(source.userId, parsed.data.userId)
          )
        )
        .limit(1)
    : [];
  if (!row) {
    throw new InboxError("unauthorized", "This grant has no source", {
      hint: "Connect again and pick a source on the consent page.",
    });
  }
  return recordCall(db, row.source, { allowedAt: row.allowedAt, now });
};
