import {
  oauthClient,
  oauthConsent,
  oauthRefreshToken,
  session,
} from "@openloops/db/schema/auth";
import { describe, expect, it } from "vitest";

import { createSource, deleteSource } from "./sources";
import { createTestRuntime } from "./test-support";

const DAY = 24 * 60 * 60 * 1000;

describe(deleteSource, () => {
  it("revokes the source's OAuth grants and leaves the others", async () => {
    const { runtime } = await createTestRuntime();
    const { db } = runtime;
    const deleted = await createSource(db, "usr_1", "OpenBot");
    const kept = await createSource(db, "usr_1", "Grok Bot");
    const now = runtime.now();

    await db.insert(oauthClient).values({
      id: "cli_row",
      clientId: "cli_1",
      redirectUris: ["https://agent.example.test/callback"],
    });
    await db.insert(session).values({
      id: "ses_1",
      token: "session-token",
      userId: "usr_1",
      expiresAt: new Date(now.getTime() + DAY),
      updatedAt: now,
      oauthSourceId: deleted.id,
    });
    const sourceIds = [deleted.id, kept.id];
    await db.insert(oauthConsent).values(
      sourceIds.map((sourceId) => ({
        id: `con_${sourceId}`,
        clientId: "cli_1",
        userId: "usr_1",
        referenceId: sourceId,
        scopes: ["openid"],
      }))
    );
    await db.insert(oauthRefreshToken).values(
      sourceIds.map((sourceId) => ({
        id: `ref_${sourceId}`,
        token: `refresh-${sourceId}`,
        clientId: "cli_1",
        userId: "usr_1",
        referenceId: sourceId,
        scopes: ["openid"],
      }))
    );

    await deleteSource(db, deleted.id);

    const sessions = await db.select().from(session);
    const consents = await db.select().from(oauthConsent);
    const tokens = await db.select().from(oauthRefreshToken);

    expect(sessions.map((row) => row.oauthSourceId)).toStrictEqual([null]);
    expect(consents.map((row) => row.referenceId)).toStrictEqual([kept.id]);
    expect(tokens.map((row) => row.referenceId)).toStrictEqual([kept.id]);
  });
});
