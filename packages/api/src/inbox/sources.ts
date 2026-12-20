import type { InboxDatabase } from "@openloops/db";
import type { ReplyAuthFormat } from "@openloops/db/inbox-types";
import { source } from "@openloops/db/schema/inbox";
import { and, eq } from "drizzle-orm";

import {
  encryptSecret,
  generateIngestKey,
  looksLikeIngestKey,
  newId,
  sha256Hex,
} from "./crypto";
import { InboxError } from "./errors";

const LAST_SEEN_THROTTLE_MS = 60 * 1000;

export const createSource = async (
  db: InboxDatabase,
  userId: string,
  name: string
) => {
  const { key, prefix } = generateIngestKey();
  const [created] = await db
    .insert(source)
    .values({
      id: newId("src"),
      userId,
      name,
      keyPrefix: prefix,
      keyHash: await sha256Hex(key),
    })
    .returning();
  if (!created) {
    throw new InboxError("conflict", "Could not create the source");
  }
  return { source: created, key };
};

export const rotateSourceKey = async (
  db: InboxDatabase,
  userId: string,
  sourceId: string
) => {
  const { key, prefix } = generateIngestKey();
  const [updated] = await db
    .update(source)
    .set({ keyPrefix: prefix, keyHash: await sha256Hex(key) })
    .where(and(eq(source.id, sourceId), eq(source.userId, userId)))
    .returning();
  if (!updated) {
    throw new InboxError("not_found", "Source not found");
  }
  return { source: updated, key };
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

export const authenticateSource = async (
  db: InboxDatabase,
  authorization: string | null,
  now: Date
) => {
  const token = authorization
    ?.match(/^Bearer\s+(?<token>.+)$/iu)
    ?.groups?.token?.trim();
  if (!(token && looksLikeIngestKey(token))) {
    throw new InboxError("unauthorized", "Missing or malformed source key", {
      hint: "Send the key from the inbox as 'Authorization: Bearer olk_…'.",
    });
  }
  const [row] = await db
    .select()
    .from(source)
    .where(eq(source.keyHash, await sha256Hex(token)))
    .limit(1);
  if (!row) {
    throw new InboxError("unauthorized", "Unknown source key", {
      hint: "The key may have been rotated. Copy the current one from the source's page.",
    });
  }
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
