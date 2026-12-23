import * as Notifications from "expo-notifications";

import { goToPlace } from "@/inbox/place";
import { authClient } from "@/lib/auth-client";
import { defer } from "@/lib/defer";
import { clearQueryCache } from "@/lib/query-client";
import { unregisterDevice } from "@/push/device";

const LONGEST_MS = 3000;

const withinLimit = async (work: Promise<void>) => {
  const { promise: timeout, reject } = defer<never>();
  const timer = setTimeout(() => reject(new Error("Timed out")), LONGEST_MS);
  await Promise.race([work, timeout]);
  clearTimeout(timer);
};

/** Leaves nothing of the account on the phone, once its session is gone. */
export const forgetAccount = async () => {
  goToPlace({ view: "needs", sourceId: undefined });
  Notifications.clearLastNotificationResponse();
  await Promise.allSettled([
    clearQueryCache(),
    Notifications.dismissAllNotificationsAsync(),
    Notifications.setBadgeCountAsync(0),
  ]);
};

/** Signs out even when the server can't be reached. */
export const signOut = async () => {
  try {
    await withinLimit(unregisterDevice());
  } catch {
    // The server would keep pushing the account's asks here: make its token worthless instead.
    await Notifications.unregisterForNotificationsAsync().catch(() => null);
  }
  // The Expo client drops the cookie and the session before it calls the server.
  await authClient.signOut().catch(() => null);
  await forgetAccount();
};
