import type { InboxDatabase } from "@rebots/db";
import type { DevicePlatform } from "@rebots/db/inbox-types";
import { pushDevice } from "@rebots/db/schema/inbox";
import { and, eq, isNull, lte } from "drizzle-orm";
import { z } from "zod";

import type { OwnerMessage } from "./notify";
import {
  describeFailure,
  errorKind,
  expoCode,
  ExpoHttpError,
  logPushFailures,
} from "./push-failures";
import type { InboxRuntime } from "./runtime";
import { mapSequentially } from "./sequential";
import { countItems } from "./views";

const EXPO_PUSH_API = "https://exp.host/--/api/v2/push";
const REQUEST_TIMEOUT_MS = 5000;
const MESSAGES_PER_REQUEST = 100;
const RECEIPTS_PER_REQUEST = 1000;
const RECEIPT_DELAY_MS = 15 * 60 * 1000;
// Apple and Google refuse a notification over 4096 bytes in all. The titles of a full
// filing alone can go past that.
const BODY_BYTES = 1500;
// The app creates this channel: Android shows nothing sent to one that doesn't exist.
const ANDROID_CHANNEL = "asks";

export const expoPushTokenSchema = z
  .string()
  .regex(/^Expo(?:nent)?PushToken\[[\w-]{1,100}\]$/u, "Not an Expo push token");

const outcomeSchema = z.object({
  status: z.string().optional().catch(undefined),
  id: z.string().optional(),
  details: z.object({ error: z.string().optional() }).nullish(),
});
type Outcome = z.infer<typeof outcomeSchema>;

const ticketsSchema = z.object({ data: z.array(outcomeSchema) });
const receiptsSchema = z.object({ data: z.record(z.string(), outcomeSchema) });

/** Its message is safe to log, which is why it doesn't keep the error behind it as its cause. */
export class PushNotSentError extends Error {
  override name = "PushNotSentError";

  constructor(error: unknown, phones: number) {
    super(describeFailure("Push not sent", errorKind(error), phones));
  }
}

const isGone = (outcome: Outcome | undefined) =>
  outcome?.details?.error === "DeviceNotRegistered";

/** A phone belongs to whoever signed in on it last. */
export const registerDevice = async (
  db: InboxDatabase,
  device: { userId: string; token: string; platform: DevicePlatform }
) => {
  await db
    .insert(pushDevice)
    .values(device)
    .onConflictDoUpdate({
      target: pushDevice.token,
      // A receipt from before says nothing about a device that has just come back.
      set: { ...device, receiptId: null, receiptDueAt: null },
    });
};

export const unregisterDevice = async (
  db: InboxDatabase,
  device: { userId: string; token: string }
) => {
  await db
    .delete(pushDevice)
    .where(
      and(
        eq(pushDevice.token, device.token),
        eq(pushDevice.userId, device.userId)
      )
    );
};

const forgetDevice = (db: InboxDatabase, token: string) =>
  db.delete(pushDevice).where(eq(pushDevice.token, token));

const chunk = <T>(items: T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size)
  );

const clip = (text: string) => {
  const { read } = new TextEncoder().encodeInto(
    text,
    new Uint8Array(BODY_BYTES)
  );
  return read < text.length ? `${text.slice(0, read)}…` : text;
};

const callExpo = async <T>(
  fetcher: typeof fetch,
  path: "send" | "getReceipts",
  body: unknown,
  schema: z.ZodType<T>
): Promise<T> => {
  const response = await fetcher(`${EXPO_PUSH_API}/${path}`, {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) {
    // An unread body would hold one of the Worker's six connections.
    await response.body?.cancel().catch(() => null);
    throw new ExpoHttpError(response.status);
  }
  return schema.parse(await response.json());
};

type DeviceRow = typeof pushDevice.$inferSelect;

/** What replaces an earlier notification about the same item. */
const replaceKey = (platform: DevicePlatform, itemId: string) =>
  // On Android collapseId also limits an offline phone to four waiting notifications.
  platform === "ios" ? { collapseId: itemId } : { tag: itemId };

const toExpoMessage = (
  device: DeviceRow,
  message: OwnerMessage,
  badge: number
) => ({
  to: device.token,
  title: message.title,
  body: clip(message.body),
  sound: "default",
  badge,
  channelId: ANDROID_CHANNEL,
  priority: message.priority,
  threadId: message.sourceId,
  data: message.itemId ? { itemId: message.itemId } : {},
  ...(message.itemId ? replaceKey(device.platform, message.itemId) : {}),
});

export const pushToDevices = async (
  deps: Pick<InboxRuntime, "db" | "fetch" | "now">,
  userId: string,
  message: OwnerMessage
) => {
  const devices = await deps.db
    .select()
    .from(pushDevice)
    .where(eq(pushDevice.userId, userId));
  if (devices.length === 0) {
    return;
  }
  const { needs } = await countItems(deps.db, userId, deps.now());

  await mapSequentially(chunk(devices, MESSAGES_PER_REQUEST), async (batch) => {
    const { data: tickets } = await callExpo(
      deps.fetch,
      "send",
      batch.map((device) => toExpoMessage(device, message, needs)),
      ticketsSchema
    ).catch((error: unknown) => {
      throw new PushNotSentError(error, batch.length);
    });
    logPushFailures(
      "Push refused by Expo",
      batch.flatMap((_, index) => {
        const ticket = tickets[index];
        if (!ticket) {
          return "no ticket";
        }
        return ticket.id || isGone(ticket)
          ? []
          : expoCode(ticket.details?.error);
      })
    );
    await mapSequentially(batch, async (device, index) => {
      const ticket = tickets[index];
      if (isGone(ticket)) {
        await forgetDevice(deps.db, device.token);
        return;
      }
      if (!ticket?.id) {
        return;
      }
      // One receipt at a time is enough to learn that a device is gone. Replacing it with
      // each push would put off the check for as long as pushes keep coming.
      await deps.db
        .update(pushDevice)
        .set({
          receiptId: ticket.id,
          receiptDueAt: new Date(deps.now().getTime() + RECEIPT_DELAY_MS),
        })
        .where(
          and(eq(pushDevice.token, device.token), isNull(pushDevice.receiptId))
        );
    });
  });
};

/**
 * Forgets the devices that Apple or Google reported gone after Expo had accepted a push.
 * Each receipt is asked for once: if that fails, the next push to the device leaves another.
 */
export const forgetGoneDevices = async (
  deps: Pick<InboxRuntime, "db" | "fetch">,
  now: Date
): Promise<number> => {
  const isDue = lte(pushDevice.receiptDueAt, now);
  const due = await deps.db.select().from(pushDevice).where(isDue);
  if (due.length === 0) {
    return 0;
  }
  await deps.db
    .update(pushDevice)
    .set({ receiptId: null, receiptDueAt: null })
    .where(isDue);

  const gone = await mapSequentially(
    chunk(due, RECEIPTS_PER_REQUEST),
    async (batch) => {
      const receipts = await callExpo(
        deps.fetch,
        "getReceipts",
        { ids: batch.map((device) => device.receiptId) },
        receiptsSchema
      ).catch((error: unknown): z.infer<typeof receiptsSchema> => {
        logPushFailures(
          "Push receipts not read",
          batch.map(() => errorKind(error))
        );
        return { data: {} };
      });
      logPushFailures(
        "Push accepted but not delivered",
        batch.flatMap(({ receiptId }) => {
          const receipt = receiptId ? receipts.data[receiptId] : undefined;
          return receipt?.status === "error" && !isGone(receipt)
            ? expoCode(receipt.details?.error)
            : [];
        })
      );
      return batch.filter(
        ({ receiptId }) => receiptId && isGone(receipts.data[receiptId])
      );
    }
  );
  const tokens = gone.flat().map((device) => device.token);
  await mapSequentially(tokens, (token) => forgetDevice(deps.db, token));
  return tokens.length;
};
