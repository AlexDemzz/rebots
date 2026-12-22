import { purgeOldDeliveryPayloads, runDueDeliveries } from "./deliveries";
import { expireDueItems, wakeSnoozedItems } from "./items";
import type { SettleOutcome } from "./items";
import { pushToOwner } from "./notify";
import type { OwnerMessage } from "./notify";
import { itemUrl } from "./public";
import type { ItemRow } from "./public";
import type { InboxRuntime } from "./runtime";
import { mapSequentially } from "./sequential";
import { purgeSignInRecords } from "./sign-in-records";

const messageFor = (
  runtime: InboxRuntime,
  row: ItemRow,
  title: string
): OwnerMessage => ({
  title,
  body: row.title,
  click: itemUrl(runtime.baseUrl, row.id),
  priority: 3,
  tags: [row.kind],
});

const settledMessage = (
  runtime: InboxRuntime,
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
  return { userId: row.userId, message: messageFor(runtime, row, title) };
};

export const runScheduledWork = async (runtime: InboxRuntime) => {
  const now = runtime.now();
  // Settled first, so nobody is told that an ask is back when its deadline has just closed it.
  const settled = await expireDueItems(runtime.db, runtime.baseUrl, now);
  const woken = await wakeSnoozedItems(runtime.db, now);
  const deliveries = await runDueDeliveries(runtime);
  const purged = await purgeOldDeliveryPayloads(runtime.db, now);
  const signInRecords = await purgeSignInRecords(runtime.db, now);

  const pushes = [
    ...woken.map((row) => ({
      userId: row.userId,
      message: messageFor(runtime, row, `Back from snooze · ${row.bot}`),
    })),
    ...settled.flatMap((outcome) => settledMessage(runtime, outcome) ?? []),
  ];
  await mapSequentially(pushes, (push) =>
    pushToOwner(runtime, push.userId, push.message)
  );

  return {
    woken: woken.length,
    settled: settled.filter((outcome) => outcome.kind !== "skipped").length,
    deliveries,
    purged,
    signInRecords,
  };
};
