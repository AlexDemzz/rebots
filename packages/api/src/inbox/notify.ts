import { PushNotSentError, pushToDevices } from "./devices";
import type { ItemRow } from "./public";
import { errorKind } from "./push-failures";
import type { InboxRuntime } from "./runtime";

export interface OwnerMessage {
  title: string;
  body: string;
  /** Opened from the notification. Null when it is about several items. */
  itemId: string | null;
  sourceId: string;
  priority: "high" | "default";
}

export type NotifyDeps = Pick<InboxRuntime, "db" | "fetch" | "now">;

/** Reaches the owner on every phone that allowed it. Never rejects: a push that fails is logged and lost. */
export const notifyOwner = async (
  deps: NotifyDeps,
  userId: string,
  message: OwnerMessage
): Promise<void> => {
  try {
    await pushToDevices(deps, userId, message);
  } catch (error) {
    console.error(
      error instanceof PushNotSentError
        ? error.message
        : `Push handling failed: ${errorKind(error)}`
    );
  }
};

export const notifyNewItems = async (
  deps: NotifyDeps,
  userId: string,
  sourceName: string,
  items: ItemRow[]
) => {
  const [first] = items;
  if (!first) {
    return;
  }
  const single = items.length === 1;
  await notifyOwner(deps, userId, {
    title: single
      ? `${first.bot} · ${sourceName}`
      : `${items.length} new items from ${sourceName}`,
    body: single
      ? first.title
      : items.map((row) => `• ${row.title}`).join("\n"),
    itemId: single ? first.id : null,
    sourceId: first.sourceId,
    priority: items.every(({ kind }) => kind === "todo") ? "default" : "high",
  });
};
