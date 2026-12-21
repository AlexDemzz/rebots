import type { InboxDatabase } from "@openloops/db";
import { userSettings } from "@openloops/db/schema/inbox";
import { eq } from "drizzle-orm";

import { assertOutboundUrl } from "./outbound-url";
import { itemUrl } from "./public";
import type { ItemRow } from "./public";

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
  click: string;
  priority: number;
  tags: string[];
}

export const pushToOwner = async (
  deps: { db: InboxDatabase; fetch: typeof fetch },
  userId: string,
  message: OwnerMessage
) => {
  const settings = await getUserSettings(deps.db, userId);
  if (!settings.ntfyTopic) {
    return false;
  }
  return publishToNtfy(
    deps.fetch,
    { server: settings.ntfyServer, topic: settings.ntfyTopic },
    message
  ).catch(() => false);
};

export const notifyNewItems = async (
  deps: { db: InboxDatabase; fetch: typeof fetch; baseUrl: string },
  userId: string,
  sourceName: string,
  items: ItemRow[]
) => {
  if (items.length === 0) {
    return;
  }
  const settings = await getUserSettings(deps.db, userId);
  if (!settings.ntfyTopic) {
    return;
  }
  const [first] = items;
  if (!first) {
    return;
  }
  const single = items.length === 1;
  await publishToNtfy(
    deps.fetch,
    { server: settings.ntfyServer, topic: settings.ntfyTopic },
    {
      title: single
        ? `${first.bot} · ${sourceName}`
        : `${items.length} new items from ${sourceName}`,
      body: single
        ? first.title
        : items.map((row) => `• ${row.title}`).join("\n"),
      click: single
        ? itemUrl(deps.baseUrl, first.id)
        : new URL("/inbox", deps.baseUrl).toString(),
      priority: Math.max(...items.map((row) => PRIORITY_BY_KIND[row.kind])),
      tags: [first.kind],
    }
  ).catch(() => false);
};
