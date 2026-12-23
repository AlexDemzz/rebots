import type { InboxDatabase } from "@rebots/db";
import { userSettings } from "@rebots/db/schema/inbox";
import { eq } from "drizzle-orm";

import { pushToDevices } from "./devices";
import { assertOutboundUrl } from "./outbound-url";
import { itemUrl } from "./public";
import type { ItemRow } from "./public";
import type { InboxRuntime } from "./runtime";

const PRIORITY_BY_KIND: Record<ItemRow["kind"], number> = {
  approval: 4,
  decision: 3,
  question: 3,
  todo: 2,
};

export const getUserSettings = async (db: InboxDatabase, userId: string) => {
  const [row] = await db
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);
  return (
    row ?? {
      userId,
      ntfyServer: "https://ntfy.sh",
      ntfyTopic: null,
      updatedAt: null,
    }
  );
};

export const saveUserSettings = async (
  db: InboxDatabase,
  baseUrl: string,
  userId: string,
  settings: { ntfyServer: string; ntfyTopic: string | null }
) => {
  assertOutboundUrl(settings.ntfyServer, baseUrl);
  await db
    .insert(userSettings)
    .values({ userId, ...settings })
    .onConflictDoUpdate({ target: userSettings.userId, set: settings });
};

export const publishToNtfy = async (
  fetcher: typeof fetch,
  target: { server: string; topic: string },
  message: {
    title: string;
    body: string;
    click: string;
    priority: number;
    tags: string[];
  }
) => {
  const response = await fetcher(target.server.replace(/\/+$/u, ""), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      topic: target.topic,
      title: message.title,
      message: message.body,
      click: message.click,
      priority: message.priority,
      tags: message.tags,
      actions: [{ action: "view", label: "Open", url: message.click }],
    }),
    signal: AbortSignal.timeout(5000),
  });
  return response.ok;
};

export interface OwnerMessage {
  title: string;
  body: string;
  /** Opened from the notification. Null when it is about several items. */
  itemId: string | null;
  sourceId: string;
  /** From 1 to 5, as ntfy counts. */
  priority: number;
  tags: string[];
}

export type NotifyDeps = Pick<InboxRuntime, "db" | "fetch" | "baseUrl" | "now">;

const pushToNtfy = async (
  deps: NotifyDeps,
  userId: string,
  { itemId, title, body, priority, tags }: OwnerMessage
) => {
  const settings = await getUserSettings(deps.db, userId);
  if (!settings.ntfyTopic) {
    return;
  }
  await publishToNtfy(
    deps.fetch,
    { server: settings.ntfyServer, topic: settings.ntfyTopic },
    {
      title,
      body,
      click: itemId
        ? itemUrl(deps.baseUrl, itemId)
        : new URL("/inbox", deps.baseUrl).toString(),
      priority,
      tags,
    }
  );
};

/** Reaches the owner on every channel they set up. Never rejects: a push that fails is lost. */
export const notifyOwner = async (
  deps: NotifyDeps,
  userId: string,
  message: OwnerMessage
): Promise<void> => {
  await Promise.allSettled([
    pushToNtfy(deps, userId, message),
    pushToDevices(deps, userId, message),
  ]);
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
    priority: Math.max(...items.map((row) => PRIORITY_BY_KIND[row.kind])),
    tags: [first.kind],
  });
};
