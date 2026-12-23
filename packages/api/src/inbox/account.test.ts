import { createAuth } from "@rebots/auth";
import {
  oauthClient,
  oauthRefreshToken,
  rateLimit,
  session,
  user,
  verification,
} from "@rebots/db/schema/auth";
import {
  delivery,
  item,
  pushDevice,
  source,
  userSettings,
} from "@rebots/db/schema/inbox";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { registerDevice } from "./devices";
import { itemInputSchema } from "./item-input";
import { answerItem } from "./items";
import { runScheduledWork } from "./jobs";
import { saveUserSettings } from "./notify";
import { sourceApi } from "./source-api";
import { createSource, updateSourceReply } from "./sources";
import { createTestRuntime } from "./test-support";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const EMAIL = "sam@example.test";

const signedIn = async () => {
  const harness = await createTestRuntime();
  const { db, baseUrl } = harness.runtime;
  let code = "";
  const auth = createAuth(
    { BETTER_AUTH_URL: baseUrl, BETTER_AUTH_SECRET: "s".repeat(32) },
    db,
    (sent) => {
      ({ code } = sent);
      return Promise.resolve();
    }
  );
  const post = (path: string, body: object, cookie = "") =>
    auth.handler(
      new Request(`${baseUrl}/api/auth${path}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: baseUrl,
          cookie,
        },
        body: JSON.stringify(body),
      })
    );

  await post("/email-otp/send-verification-otp", {
    email: EMAIL,
    type: "sign-in",
  });
  const response = await post("/sign-in/email-otp", {
    email: EMAIL,
    otp: code,
  });
  const cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");
  const [owner] = await db.select().from(user).where(eq(user.email, EMAIL));
  if (!owner) {
    throw new Error("Nobody signed in");
  }
  return {
    ...harness,
    userId: owner.id,
    deleteAccount: () => post("/delete-user", {}, cookie),
  };
};

const fillInbox = async (
  { runtime }: Pick<Awaited<ReturnType<typeof signedIn>>, "runtime">,
  userId: string
) => {
  const created = await createSource(runtime.db, userId, "OpenBot");
  await updateSourceReply(runtime.db, {
    userId,
    sourceId: created.id,
    replyUrl: "https://hooks.example.test/answers",
    replyAuth: "standard-webhooks",
    replySecret: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw",
    masterSecret: runtime.masterSecret,
    baseUrl: runtime.baseUrl,
  });
  const [filed] = await sourceApi(runtime, created).fileItems([
    itemInputSchema.parse({
      bot: "seo",
      dedupe_key: "publish",
      kind: "decision",
      title: "Publish today?",
      actions: [{ id: "yes", label: "Yes" }],
    }),
  ]);
  if (!filed) {
    throw new Error("Nothing was filed");
  }
  await answerItem(runtime.db, {
    userId,
    itemId: filed.item.id,
    action: "yes",
    text: null,
    by: "owner",
    baseUrl: runtime.baseUrl,
    now: runtime.now(),
  });
  await saveUserSettings(runtime.db, runtime.baseUrl, userId, {
    ntfyServer: "https://ntfy.sh",
    ntfyTopic: "topic",
  });
  await registerDevice(runtime.db, {
    userId,
    token: `ExponentPushToken[${userId}]`,
    platform: "ios",
  });
};

describe("deleting an account", () => {
  it("leaves nothing of it, and nobody else's inbox is touched", async () => {
    const account = await signedIn();
    const { db } = account.runtime;
    await fillInbox(account, account.userId);
    await fillInbox(account, "usr_1");

    const response = await account.deleteAccount();

    expect(response.status).toBe(200);
    await expect(db.select().from(user)).resolves.toMatchObject([
      { id: "usr_1" },
    ]);
    await expect(db.select().from(session)).resolves.toStrictEqual([]);

    // One row each: the other owner's.
    const left = await Promise.all(
      [source, item, delivery, userSettings, pushDevice].map((table) =>
        db.select({ userId: table.userId }).from(table)
      )
    );

    expect(left).toStrictEqual(left.map(() => [{ userId: "usr_1" }]));
  });

  it("asks for a new sign-in when the last one is over a day old", async () => {
    const account = await signedIn();
    const { db } = account.runtime;
    await db.update(session).set({ createdAt: new Date(Date.now() - 2 * DAY) });

    const response = await account.deleteAccount();

    await expect(response.json()).resolves.toMatchObject({
      code: "SESSION_EXPIRED",
    });
    await expect(
      db.select().from(user).where(eq(user.id, account.userId))
    ).resolves.toHaveLength(1);
  });
});

describe("sign-in records", () => {
  it("are erased once they are of no use, and only then", async () => {
    const { runtime, userId } = await signedIn();
    const { db } = runtime;
    const [live] = await db.select().from(session);
    if (!live) {
      throw new Error("No session");
    }
    await db.insert(session).values({
      ...live,
      id: "ended",
      token: "ended",
      expiresAt: new Date(Date.now() - HOUR),
    });
    await db.insert(verification).values([
      {
        id: "old",
        identifier: "old",
        value: "1",
        expiresAt: new Date(Date.now() - HOUR),
      },
      {
        id: "new",
        identifier: "new",
        value: "1",
        expiresAt: new Date(Date.now() + HOUR),
      },
    ]);
    await db.insert(rateLimit).values([
      { id: "a", key: "a", count: 1, lastRequest: Date.now() - 2 * DAY },
      { id: "b", key: "b", count: 1, lastRequest: Date.now() },
    ]);
    // An agent connected during the session that ended.
    await db
      .insert(oauthClient)
      .values({ id: "c", clientId: "agent", redirectUris: [] });
    await db.insert(oauthRefreshToken).values({
      id: "r",
      token: "r",
      clientId: "agent",
      sessionId: "ended",
      userId,
      scopes: ["offline_access"],
    });

    await runScheduledWork(runtime);

    await expect(db.select().from(session)).resolves.toMatchObject([
      { id: live.id },
    ]);

    const codes = await db.select({ id: verification.id }).from(verification);

    expect(
      codes.filter(({ id }) => id === "old" || id === "new")
    ).toStrictEqual([{ id: "new" }]);

    const counters = await db.select({ id: rateLimit.id }).from(rateLimit);

    expect(counters.filter(({ id }) => id === "a" || id === "b")).toStrictEqual(
      [{ id: "b" }]
    );
    await expect(db.select().from(oauthRefreshToken)).resolves.toMatchObject([
      { id: "r", sessionId: null },
    ]);
  });
});
