import { purgeOldDeliveryPayloads, runDueDeliveries } from "./deliveries";
import { forgetGoneDevices } from "./devices";
import { expireDueItems, wakeSnoozedItems } from "./items";
import type { SettleOutcome } from "./items";
import { notifyOwner } from "./notify";
import type { OwnerMessage } from "./notify";
import type { ItemRow } from "./public";
import type { InboxRuntime } from "./runtime";
import { runInGroups } from "./sequential";
import { purgeSignInRecords } from "./sign-in-records";

const messageFor = (row: ItemRow, title: string): OwnerMessage => ({
  title,
  body: row.title,
  itemId: row.id,
  sourceId: row.sourceId,
  priority: 3,
  tags: [row.kind],
});

const settledMessage = (
  outcome: SettleOutcome
): { userId: string; message: OwnerMessage } | null => {
  if (outcome.kind === "skipped") {
    return null;
  }
  const row = outcome.item;
  const title =
    outcome.kind === "answered"
      ? `Default applied: ${row.answer?.actionLabel ?? "default"}`
      : `Expired with no answer · ${row.bot}`;
  return { userId: row.userId, message: messageFor(row, title) };
};

// A Worker holds six connections at once. A seventh push would spend its timeout in the queue.
const PUSHES_AT_ONCE = 5;

/** Runs one part of the scheduled work. If it breaks, the parts after it still run. */
const attempt = async <T>(
  part: string,
  work: () => Promise<T>,
  otherwise: T
): Promise<T> => {
  try {
    return await work();
  } catch (error) {
    console.error(`Scheduled work: ${part} failed`, error);
    return otherwise;
  }
};

export const runScheduledWork = async (runtime: InboxRuntime) => {
  const { db } = runtime;
  const now = runtime.now();
  // Settled first, so nobody is told that an ask is back when its deadline has just closed it.
  const settled = await attempt(
    "deadlines",
    () => expireDueItems(db, runtime.baseUrl, now),
    []
  );
  const woken = await attempt("snoozes", () => wakeSnoozedItems(db, now), []);
  const deliveries = await attempt(
    "deliveries",
    () => runDueDeliveries(runtime),
    { attempted: 0, errors: 1 }
  );
  const purged = await attempt(
    "old payloads",
    () => purgeOldDeliveryPayloads(db, now),
    0
  );
  const signInRecords = await attempt(
    "sign-in records",
    () => purgeSignInRecords(db, now),
    0
  );

  const pushes = [
    ...woken.map((row) => ({
      userId: row.userId,
      message: messageFor(row, `Back from snooze · ${row.bot}`),
    })),
    ...settled.flatMap((outcome) => settledMessage(outcome) ?? []),
  ];
  await runInGroups(pushes, PUSHES_AT_ONCE, (push) =>
    notifyOwner(runtime, push.userId, push.message)
  );

  const goneDevices = await attempt(
    "gone devices",
    () => forgetGoneDevices(runtime, now),
    0
  );

  return {
    woken: woken.length,
    settled: settled.filter((outcome) => outcome.kind !== "skipped").length,
    deliveries,
    purged,
    signInRecords,
    goneDevices,
  };
};
