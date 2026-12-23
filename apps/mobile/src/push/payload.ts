import type { Notification } from "expo-notifications";

const ITEM_ID = /^[\w-]{1,64}$/u;

/** Sent by packages/api/src/inbox/devices.ts. Several asks filed at once name none of them. */
export const itemIdOf = (notification: Notification): string | undefined => {
  const itemId: unknown = notification.request.content.data?.itemId;
  return typeof itemId === "string" && ITEM_ID.test(itemId)
    ? itemId
    : undefined;
};

/** A later push about the same ask replaces the earlier one and takes its id, so the date counts too. */
export const keyOf = (notification: Notification) =>
  `${notification.request.identifier} ${notification.date}`;
