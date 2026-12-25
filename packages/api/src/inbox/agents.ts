import type { InboxDatabase } from "@rebots/db";
import {
  oauthAccessToken,
  oauthClient,
  oauthConsent,
  oauthRefreshToken,
} from "@rebots/db/schema/auth";
import { and, desc, eq, isNotNull, max } from "drizzle-orm";

import { InboxError } from "./errors";

/** One agent on one source: what its owner allowed, and what they can take back. */
export interface Grant {
  userId: string;
  sourceId: string;
  clientId: string;
}

/** The agents that may act as a source, latest first. An agent picks its own name: only where it was let in from is a fact. */
export const listAgents = async (
  db: InboxDatabase,
  { userId, sourceId }: Omit<Grant, "clientId">
) => {
  const rows = await db
    .select({
      clientId: oauthConsent.clientId,
      name: oauthClient.name,
      redirectUris: oauthClient.redirectUris,
      connectedAt: oauthConsent.updatedAt,
    })
    .from(oauthConsent)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .where(
      and(
        eq(oauthConsent.userId, userId),
        eq(oauthConsent.referenceId, sourceId)
      )
    )
    .orderBy(desc(oauthConsent.updatedAt));
  return rows.map(({ redirectUris, ...row }) => ({
    ...row,
    redirectUris: Array.isArray(redirectUris) ? redirectUris.map(String) : [],
  }));
};

/** When this owner last let an agent into each of their sources. */
export const lastAllowed = async (db: InboxDatabase, userId: string) => {
  const rows = await db
    .select({
      sourceId: oauthConsent.referenceId,
      allowedAt: max(oauthConsent.updatedAt),
    })
    .from(oauthConsent)
    .where(
      and(eq(oauthConsent.userId, userId), isNotNull(oauthConsent.referenceId))
    )
    .groupBy(oauthConsent.referenceId);
  return new Map(rows.map((row) => [row.sourceId, row.allowedAt]));
};

/** The source an agent was last let into by this owner, if it ever was. */
export const lastSourceOf = async (
  db: InboxDatabase,
  { userId, clientId }: Omit<Grant, "sourceId">
) => {
  const [row] = await db
    .select({ sourceId: oauthConsent.referenceId })
    .from(oauthConsent)
    .where(
      and(
        eq(oauthConsent.userId, userId),
        eq(oauthConsent.clientId, clientId),
        isNotNull(oauthConsent.referenceId)
      )
    )
    .orderBy(desc(oauthConsent.updatedAt))
    .limit(1);
  return row?.sourceId ?? null;
};

/**
 * Takes one agent off a source and leaves the asks it filed. The consent goes first: every call
 * needs it, so the agent is out at once, whatever the time left on its access token.
 */
export const disconnectAgent = async (db: InboxDatabase, grant: Grant) => {
  const removed = await db
    .delete(oauthConsent)
    .where(
      and(
        eq(oauthConsent.userId, grant.userId),
        eq(oauthConsent.referenceId, grant.sourceId),
        eq(oauthConsent.clientId, grant.clientId)
      )
    )
    .returning({ id: oauthConsent.id });
  if (removed.length === 0) {
    throw new InboxError("not_found", "This agent isn't connected");
  }
  await db
    .delete(oauthAccessToken)
    .where(
      and(
        eq(oauthAccessToken.userId, grant.userId),
        eq(oauthAccessToken.referenceId, grant.sourceId),
        eq(oauthAccessToken.clientId, grant.clientId)
      )
    );
  await db
    .delete(oauthRefreshToken)
    .where(
      and(
        eq(oauthRefreshToken.userId, grant.userId),
        eq(oauthRefreshToken.referenceId, grant.sourceId),
        eq(oauthRefreshToken.clientId, grant.clientId)
      )
    );
};
