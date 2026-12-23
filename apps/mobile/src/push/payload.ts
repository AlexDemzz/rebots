import type { Notification } from "expo-notifications";
import { z } from "zod";

// What packages/api/src/inbox/devices.ts sends. Several asks filed at once name none of them.
const payloadSchema = z.object({
  itemId: z
    .string()
    .regex(/^[\w-]{1,64}$/u)
    .optional()
    .catch(undefined),
});

export const itemIdOf = (notification: Notification): string | undefined =>
  payloadSchema.safeParse(notification.request.content.data).data?.itemId;

/** A later push about the same ask replaces the earlier one and takes its id, so the date counts too. */
export const keyOf = (notification: Notification) =>
  `${notification.request.identifier} ${notification.date}`;
