import { queryOptions, useQuery } from "@tanstack/react-query";
import Constants from "expo-constants";
import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";

import { count } from "@/analytics/usage";
import { queryClient } from "@/lib/query-client";

import { registerDevice } from "./device";

const isAndroid = process.env.EXPO_OS === "android";

/** The server sends to this channel (packages/api/src/inbox/devices.ts). Android drops what comes for one that doesn't exist. */
const CHANNEL = "asks";

/** `off` can still be asked for. `blocked` only changes in the system's settings. */
export type PushAccess = "on" | "off" | "blocked";

/** Must run before the permission is asked for: Android ties the question to a channel. */
export const createChannel = async () => {
  if (isAndroid) {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Asks",
      description: "What your bots need you for",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
};

/** Android lets the owner mute the channel while the permission stays granted. */
const isMuted = async () => {
  if (!isAndroid) {
    return false;
  }
  const channel = await Notifications.getNotificationChannelAsync(CHANNEL);
  return channel?.importance === Notifications.AndroidImportance.NONE;
};

export const readAccess = async (): Promise<PushAccess> => {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (granted) {
    return (await isMuted()) ? "blocked" : "on";
  }
  return canAskAgain ? "off" : "blocked";
};

const accessQuery = queryOptions({
  queryKey: ["push-access"],
  queryFn: readAccess,
  // Read again on each return to the app: the owner may come from the system's settings.
  staleTime: 0,
  networkMode: "always",
  meta: { persist: false },
});

export const usePushAccess = () => useQuery(accessQuery).data;

/** Shows the system's question, which iOS only ever shows once. */
export const askForPush = async () => {
  await createChannel();
  await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });
  const access = await readAccess();
  queryClient.setQueryData(accessQuery.queryKey, access);
  count("notifications_answered", {
    result: access === "on" ? "granted" : "denied",
  });
  if (access === "on") {
    await registerDevice();
  }
  return access;
};

/** On Android, straight to the notifications of the app: its settings open one level higher. */
export const openPushSettings = async () => {
  const app = Constants.expoConfig?.android?.package;
  if (isAndroid && app) {
    await Linking.sendIntent("android.settings.APP_NOTIFICATION_SETTINGS", [
      { key: "android.provider.extra.APP_PACKAGE", value: app },
    ]);
    return;
  }
  await Linking.openSettings();
};
