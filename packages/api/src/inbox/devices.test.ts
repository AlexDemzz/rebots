import { user } from "@rebots/db/schema/auth";
import { pushDevice } from "@rebots/db/schema/inbox";
import { describe, expect, it } from "vitest";

import {
  expoPushTokenSchema,
  registerDevice,
  unregisterDevice,
} from "./devices";
import { itemInputSchema } from "./item-input";
import { answerItem, snoozeItem } from "./items";
import { runScheduledWork } from "./jobs";
import { saveUserSettings } from "./notify";
import { UNDO_WINDOW_MS } from "./retry";
import { sourceApi } from "./source-api";
import { createSource, updateSourceReply } from "./sources";
import { createTestRuntime } from "./test-support";
import type { RecordedRequest } from "./test-support";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const IPHONE = "ExponentPushToken[iphone]";
const PIXEL = "ExponentPushToken[pixel]";
const SEND = "https://exp.host/--/api/v2/push/send";
const RECEIPTS = "https://exp.host/--/api/v2/push/getReceipts";
const NTFY = "https://ntfy.sh";
const WEBHOOK = "https://hooks.example.test/answers";

const GONE = { status: "error", details: { error: "DeviceNotRegistered" } };

interface ExpoMessage {
  to: string;
  title: string;
  body: string;
  data: { itemId?: string };
  [field: string]: unknown;
}

/** Answers as Expo does. A token in `gone` is one that Expo already knows is dead. */
const expo =
  ({
    gone = [],
    receipts = {},
  }: { gone?: string[]; receipts?: Record<string, unknown> } = {}) =>
  ({ url, body }: RecordedRequest) => {
    if (url === SEND) {
      const messages: ExpoMessage[] = JSON.parse(body);
      return Response.json({
        data: messages.map(({ to }) =>
          gone.includes(to) ? GONE : { status: "ok", id: `ticket-${to}` }
        ),
      });
    }
    return url === RECEIPTS
      ? Response.json({ data: receipts })
      : new Response(null, { status: 200 });
  };

const setup = async ({ ntfy = false }: { ntfy?: boolean } = {}) => {
  const harness = await createTestRuntime();
  const { runtime, requests, settle } = harness;
  const { db, baseUrl } = runtime;
  harness.respondWith(expo());
  await db
    .insert(user)
    .values({ id: "usr_2", name: "Other", email: "other@example.test" });
  if (ntfy) {
    await saveUserSettings(db, baseUrl, "usr_1", {
      ntfyServer: NTFY,
      ntfyTopic: "topic",
    });
  }
  const source = await createSource(db, "usr_1", "OpenBot");
  const file = async (...inputs: object[]) => {
    const filed = await sourceApi(runtime, source).fileItems(
      inputs.map((input, index) =>
        itemInputSchema.parse({
          bot: "seo",
          dedupe_key: `ask-${index}`,
          title: `Ask ${index}`,
          ...input,
        })
      )
    );
    await settle();
    return filed.map(({ item }) => item.id);
  };
  return {
    ...harness,
    db,
    source,
    file,
    register: (token: string, platform: "ios" | "android", userId = "usr_1") =>
      registerDevice(db, { userId, token, platform }),
    owners: () =>
      db
        .select({ token: pushDevice.token, userId: pushDevice.userId })
        .from(pushDevice),
    /** The messages of each request to Expo since the last call, and the titles ntfy got. */
    sent: () => {
      const taken = requests.splice(0);
      const bodiesTo = (url: string) =>
        taken
          .filter((request) => request.url === url)
          .map((request) => JSON.parse(request.body));
      const expoRequests: ExpoMessage[][] = bodiesTo(SEND);
      const ntfyMessages: { title: string }[] = bodiesTo(NTFY);
      return {
        expo: expoRequests,
        ntfy: ntfyMessages.map(({ title }) => title),
      };
    },
  };
};

describe("reaching the owner", () => {
  it("sends a new item to ntfy and to each device, with what the app needs", async () => {
    const { source, file, register, sent } = await setup({ ntfy: true });
    await register(IPHONE, "ios");
    await register(PIXEL, "android");

    const [itemId] = await file({ kind: "approval", title: "Ship it?" });

    const common = {
      title: "seo · OpenBot",
      body: "Ship it?",
      sound: "default",
      badge: 1,
      channelId: "asks",
      priority: "high",
      threadId: source.id,
      data: { itemId },
    };

    expect(sent()).toStrictEqual({
      ntfy: ["seo · OpenBot"],
      expo: [
        [
          { to: IPHONE, ...common, collapseId: itemId },
          { to: PIXEL, ...common, tag: itemId },
        ],
      ],
    });
  });

  it("sends one notification for a filing of several, small enough for Apple and Google", async () => {
    const { file, register, sent } = await setup();
    await register(IPHONE, "ios");

    await file(
      ...Array.from({ length: 25 }, (_, index) => ({
        title: `${index} ${"é".repeat(130)}`,
      }))
    );

    const [messages] = sent().expo;

    expect(messages).toMatchObject([
      { title: "25 new items from OpenBot", badge: 25, data: {} },
    ]);
    expect(
      new TextEncoder().encode(JSON.stringify(messages)).length
    ).toBeLessThan(4096);
  });

  it("tells both channels about wakes, defaults, expiries and failed deliveries", async () => {
    const harness = await setup({ ntfy: true });
    const { runtime, db, source, file, register, sent, advance } = harness;
    await register(IPHONE, "ios");
    const deadline = new Date(Date.now() + HOUR).toISOString();
    const [snoozed, defaulted, expired, answered] = await file(
      { title: "Later?" },
      {
        title: "Hold?",
        actions: [{ id: "hold", label: "Hold" }],
        default_action: "hold",
        expires_at: deadline,
      },
      { title: "Too late?", expires_at: deadline },
      { title: "Post it?" }
    );
    const now = runtime.now();
    await snoozeItem(db, {
      userId: "usr_1",
      itemId: snoozed ?? "",
      until: new Date(now.getTime() + HOUR),
      now,
    });
    await updateSourceReply(db, {
      userId: "usr_1",
      sourceId: source.id,
      replyUrl: WEBHOOK,
      replyAuth: "none",
      replySecret: null,
      masterSecret: runtime.masterSecret,
      baseUrl: runtime.baseUrl,
    });
    await answerItem(db, {
      userId: "usr_1",
      itemId: answered ?? "",
      action: null,
      text: "Yes",
      by: "owner",
      baseUrl: runtime.baseUrl,
      now,
    });
    sent();
    harness.respondWith((request) =>
      request.url === WEBHOOK
        ? new Response(null, {
            status: request.body.includes("Post it?") ? 404 : 200,
          })
        : expo()(request)
    );

    advance(HOUR + UNDO_WINDOW_MS);
    await runScheduledWork(runtime);

    const { ntfy, expo: pushes } = sent();
    const byItem = Object.fromEntries(
      pushes.flat().map(({ data, title }) => [data.itemId, title])
    );

    expect(byItem).toStrictEqual({
      [snoozed ?? ""]: "Back from snooze · seo",
      [defaulted ?? ""]: "Default applied: Hold",
      [expired ?? ""]: "Expired with no answer · seo",
      [answered ?? ""]: "Not delivered to seo",
    });
    expect(ntfy.toSorted()).toStrictEqual(Object.values(byItem).toSorted());
  });

  it.each([
    ["ntfy", NTFY],
    ["Expo", SEND],
  ])("still uses the other channel when %s is down", async (_, down) => {
    const { file, register, requests, respondWith } = await setup({
      ntfy: true,
    });
    await register(IPHONE, "ios");
    respondWith((request) => {
      if (request.url === down) {
        throw new Error("Unreachable");
      }
      return expo()(request);
    });

    await expect(file({})).resolves.toHaveLength(1);

    expect(requests.map(({ url }) => url).toSorted()).toStrictEqual([
      SEND,
      NTFY,
    ]);
  });
});

describe("devices", () => {
  it("moves a phone to the account that signed in on it last", async () => {
    const { file, register, owners, sent } = await setup();
    await register(IPHONE, "ios");
    await register(IPHONE, "ios", "usr_2");

    await file({});

    await expect(owners()).resolves.toStrictEqual([
      { token: IPHONE, userId: "usr_2" },
    ]);
    expect(sent().expo).toStrictEqual([]);
  });

  it("unregisters only one's own phone", async () => {
    const { db, register, owners } = await setup();
    await register(IPHONE, "ios");
    await register(PIXEL, "android", "usr_2");

    await unregisterDevice(db, { userId: "usr_1", token: IPHONE });
    await unregisterDevice(db, { userId: "usr_1", token: PIXEL });

    await expect(owners()).resolves.toStrictEqual([
      { token: PIXEL, userId: "usr_2" },
    ]);
  });

  it("refuses a token that Expo did not issue", () => {
    expect(expoPushTokenSchema.safeParse(IPHONE).success).toBeTruthy();
    expect(expoPushTokenSchema.safeParse("fcm:abc").success).toBeFalsy();
  });

  it("forgets a phone that Expo says is gone, and keeps the others", async () => {
    const { file, register, owners, respondWith } = await setup();
    await register(IPHONE, "ios");
    await register(PIXEL, "android");
    respondWith(expo({ gone: [IPHONE] }));

    await file({});

    await expect(owners()).resolves.toStrictEqual([
      { token: PIXEL, userId: "usr_1" },
    ]);
  });
});

describe("push receipts", () => {
  const receipts = { [`ticket-${IPHONE}`]: GONE };

  it("forget a phone found gone after the push was accepted, however often it is pushed to", async () => {
    const { runtime, file, register, owners, respondWith, advance } =
      await setup();
    await register(IPHONE, "ios");
    await register(PIXEL, "android");
    respondWith(expo({ receipts }));

    await file({ dedupe_key: "first" });
    advance(10 * MINUTE);
    await file({ dedupe_key: "second" });
    await runScheduledWork(runtime);

    await expect(owners()).resolves.toHaveLength(2);

    advance(5 * MINUTE);
    await runScheduledWork(runtime);

    await expect(owners()).resolves.toStrictEqual([
      { token: PIXEL, userId: "usr_1" },
    ]);
  });

  it("from before a phone came back don't remove it", async () => {
    const { runtime, file, register, owners, respondWith, advance } =
      await setup();
    await register(IPHONE, "ios");
    respondWith(expo({ receipts }));
    await file({});

    await register(IPHONE, "ios");
    advance(HOUR);
    await runScheduledWork(runtime);

    await expect(owners()).resolves.toHaveLength(1);
  });
});
