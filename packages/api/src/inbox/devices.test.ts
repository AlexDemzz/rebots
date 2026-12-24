import { inspect } from "node:util";

import { user } from "@rebots/db/schema/auth";
import { pushDevice } from "@rebots/db/schema/inbox";
import { describe, expect, it, vi } from "vitest";

import {
  expoPushTokenSchema,
  registerDevice,
  unregisterDevice,
} from "./devices";
import { itemInputSchema } from "./item-input";
import { answerItem, snoozeItem } from "./items";
import { runScheduledWork } from "./jobs";
import { UNDO_WINDOW_MS } from "./retry";
import { mapSequentially } from "./sequential";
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

const setup = async () => {
  const errorLog = vi.spyOn(console, "error").mockReturnValue();
  errorLog.mockClear();
  const harness = await createTestRuntime();
  const { runtime, requests, settle } = harness;
  const { db } = runtime;
  harness.respondWith(expo());
  await db
    .insert(user)
    .values({ id: "usr_2", name: "Other", email: "other@example.test" });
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
    /** Every line of the error log since this setup, with all of its arguments. */
    logged: (): unknown[][] => [...errorLog.mock.calls],
    owners: () =>
      db
        .select({ token: pushDevice.token, userId: pushDevice.userId })
        .from(pushDevice),
    /** The messages of each request to Expo since the last call. */
    sent: (): ExpoMessage[][] =>
      requests
        .splice(0)
        .filter((request) => request.url === SEND)
        .map((request) => JSON.parse(request.body)),
  };
};

describe("reaching the owner", () => {
  it("sends a new item to each device, with what the app needs", async () => {
    const { source, file, register, sent } = await setup();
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

    expect(sent()).toStrictEqual([
      [
        { to: IPHONE, ...common, collapseId: itemId },
        { to: PIXEL, ...common, tag: itemId },
      ],
    ]);
  });

  it("sends one notification for a filing of several, small enough for Apple and Google", async () => {
    const { file, register, sent } = await setup();
    await register(IPHONE, "ios");

    await file(
      ...Array.from({ length: 25 }, (_, index) => ({
        title: `${index} ${"é".repeat(130)}`,
      }))
    );

    const [messages] = sent();

    expect(messages).toMatchObject([
      { title: "25 new items from OpenBot", badge: 25, data: {} },
    ]);
    expect(
      new TextEncoder().encode(JSON.stringify(messages)).length
    ).toBeLessThan(4096);
  });

  it("tells about wakes, defaults, expiries and failed deliveries", async () => {
    const harness = await setup();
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

    const byItem = Object.fromEntries(
      sent()
        .flat()
        .map(({ data, title }) => [data.itemId, title])
    );

    expect(byItem).toStrictEqual({
      [snoozed ?? ""]: "Back from snooze · seo",
      [defaulted ?? ""]: "Default applied: Hold",
      [expired ?? ""]: "Expired with no answer · seo",
      [answered ?? ""]: "Not delivered to seo",
    });
  });

  it("files the ask even when Expo can't be reached", async () => {
    const { file, register, respondWith, logged } = await setup();
    await register(IPHONE, "ios");
    respondWith(() => {
      throw new Error("Unreachable");
    });

    await expect(file({})).resolves.toHaveLength(1);
    expect(logged()).toStrictEqual([["Push not sent: Error (phones: 1)"]]);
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
    expect(sent()).toStrictEqual([]);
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
    const { file, register, owners, respondWith, logged } = await setup();
    await register(IPHONE, "ios");
    await register(PIXEL, "android");
    respondWith(expo({ gone: [IPHONE] }));

    await file({});

    await expect(owners()).resolves.toStrictEqual([
      { token: PIXEL, userId: "usr_1" },
    ]);
    expect(logged()).toStrictEqual([]);
  });
});

describe("push receipts", () => {
  const receipts = { [`ticket-${IPHONE}`]: GONE };

  it("forget a phone found gone after the push was accepted, however often it is pushed to", async () => {
    const { runtime, file, register, owners, respondWith, advance, logged } =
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
    expect(logged()).toStrictEqual([]);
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

describe("the log of failed pushes", () => {
  const TITLE = "Fire the accountant?";
  const TEXT = "Their last invoice was wrong";
  const OTHER = "ExponentPushToken[other]";
  const LEAK = `"${IPHONE}" could not get "${TITLE}": ${TEXT}`;

  const refusal = (error?: string) => ({
    status: "error",
    message: LEAK,
    ...(error === undefined ? {} : { details: { error, fcm: LEAK } }),
  });

  /** Three phones, and a way to file an ask whose title and text must stay private. */
  const setupPhones = async () => {
    const harness = await setup();
    await harness.register(IPHONE, "ios");
    await harness.register(PIXEL, "android");
    await harness.register(OTHER, "ios");
    return {
      ...harness,
      fileAsk: () => harness.file({ title: TITLE, body: TEXT }),
    };
  };

  /** Files an ask that Expo accepts, then runs the job that reads its receipts. */
  const readReceipts = async (
    respond: (request: RecordedRequest) => Response
  ) => {
    const harness = await setupPhones();
    await harness.fileAsk();
    harness.respondWith((request) =>
      request.url === RECEIPTS ? respond(request) : expo()(request)
    );
    harness.advance(HOUR);
    await runScheduledWork(harness.runtime);
    return harness;
  };

  const brokenCalls = [
    {
      failure: "a network error",
      respond: () => {
        throw new TypeError(LEAK);
      },
      kind: "TypeError",
    },
    {
      failure: "a timeout",
      respond: () => {
        throw new DOMException(LEAK, "TimeoutError");
      },
      kind: "TimeoutError",
    },
    {
      failure: "an HTTP error",
      respond: () =>
        Response.json(
          { errors: [{ code: "UNAUTHORIZED", message: LEAK }] },
          { status: 401 }
        ),
      kind: "HTTP 401",
    },
    {
      failure: "an answer that is not JSON",
      respond: () => new Response(LEAK),
      kind: "SyntaxError",
    },
    {
      failure: "an answer of another shape",
      respond: () => Response.json({ data: { [IPHONE]: LEAK } }),
      kind: "ZodError",
    },
  ];

  it.each(brokenCalls)(
    "has one line when a send meets $failure",
    async ({ respond, kind }) => {
      const { fileAsk, respondWith, logged } = await setupPhones();
      respondWith(respond);

      await expect(fileAsk()).resolves.toHaveLength(1);

      expect(logged()).toStrictEqual([[`Push not sent: ${kind} (phones: 3)`]]);
    }
  );

  it.each(brokenCalls)(
    "has one line when the receipts call meets $failure",
    async ({ respond, kind }) => {
      const { owners, logged } = await readReceipts(respond);

      expect(logged()).toStrictEqual([
        [`Push receipts not read: ${kind} (phones: 3)`],
      ]);
      await expect(owners()).resolves.toHaveLength(3);
    }
  );

  it("has one line for each kind of refused ticket", async () => {
    const { fileAsk, respondWith, owners, logged } = await setupPhones();
    respondWith(() =>
      Response.json({
        data: [
          refusal("InvalidCredentials"),
          refusal("MessageTooBig"),
          refusal("InvalidCredentials"),
        ],
      })
    );

    await fileAsk();

    expect(logged()).toStrictEqual([
      ["Push refused by Expo: InvalidCredentials (phones: 2)"],
      ["Push refused by Expo: MessageTooBig (phones: 1)"],
    ]);
    await expect(owners()).resolves.toHaveLength(3);
  });

  it("counts the phones that Expo's answer leaves out", async () => {
    const { fileAsk, respondWith, logged } = await setupPhones();
    respondWith(() =>
      Response.json({ data: [{ status: "ok", id: "ticket" }] })
    );

    await fileAsk();

    expect(logged()).toStrictEqual([
      ["Push refused by Expo: no ticket (phones: 2)"],
    ]);
  });

  it("has one line for each kind of failed receipt, and none for a phone that is gone", async () => {
    const { owners, logged } = await readReceipts(() =>
      Response.json({
        data: {
          [`ticket-${IPHONE}`]: refusal("MismatchSenderId"),
          [`ticket-${PIXEL}`]: GONE,
          [`ticket-${OTHER}`]: refusal(),
        },
      })
    );

    expect(logged()).toStrictEqual([
      ["Push accepted but not delivered: MismatchSenderId (phones: 1)"],
      ["Push accepted but not delivered: no code (phones: 1)"],
    ]);
    await expect(owners()).resolves.toHaveLength(2);
  });

  it("says when the phones can't be read from the database", async () => {
    const { db, fileAsk, logged } = await setupPhones();
    await db.run("drop table push_device");

    await expect(fileAsk()).resolves.toHaveLength(1);

    expect(logged()).toStrictEqual([
      ["Push handling failed: DrizzleQueryError"],
    ]);
  });

  it.each([IPHONE, TITLE, TEXT, "Accountant", "usr_1"])(
    "never repeats what Expo puts where the code goes: %s",
    async (code) => {
      const { requests, fileAsk, respondWith, logged } = await setupPhones();
      respondWith(() =>
        Response.json({
          data: [refusal(code), refusal(code), refusal(code)],
        })
      );

      await fileAsk();

      // The private values were there to leak: they went out in the request.
      expect(requests[0]?.body).toContain(TITLE);
      expect(requests[0]?.body).toContain(IPHONE);
      expect(logged()).toStrictEqual([
        ["Push refused by Expo: unrecognized code (phones: 3)"],
      ]);
    }
  );

  it("never holds a title, a text or a token, however a push fails", async () => {
    const tickets = [refusal(IPHONE), refusal(TITLE), refusal(TEXT)];
    const receipts = Object.fromEntries(
      [IPHONE, PIXEL, OTHER].map((token) => [`ticket-${token}`, refusal(TEXT)])
    );
    const refuse = ({ url }: RecordedRequest) =>
      Response.json({ data: url === SEND ? tickets : receipts });

    const lines = await mapSequentially(
      [...brokenCalls.map(({ respond }) => respond), refuse],
      async (respond) => {
        const { fileAsk, respondWith, logged } = await setupPhones();
        respondWith(respond);
        await fileAsk();
        const onSend = logged();
        const receiptsRun = await readReceipts(respond);
        return [...onSend, ...receiptsRun.logged()];
      }
    );

    expect(lines.map(({ length }) => length)).toStrictEqual([2, 2, 2, 2, 2, 2]);

    // `inspect` also shows what an error object would print: its message, cause and fields.
    const log = inspect(lines, { depth: null });
    for (const secret of [TITLE, TEXT, "PushToken", "iphone", "pixel"]) {
      expect(log).not.toContain(secret);
    }
  });
});
