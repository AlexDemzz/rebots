import Constants from "expo-constants";
import * as Notifications from "expo-notifications";

import { trpcClient } from "@/lib/trpc";

const platform = process.env.EXPO_OS === "android" ? "android" : "ios";

let token: string | undefined;
let registration: Promise<void> | undefined;
let hasSaidWhy = false;

const readProjectId = (): string | undefined =>
  Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;

const register = async (projectId: string) => {
  try {
    const { granted } = await Notifications.getPermissionsAsync();
    if (!granted) {
      return;
    }
    ({ data: token } = await Notifications.getExpoPushTokenAsync({
      projectId,
      // A simulator can't tell, and Expo would then push through Apple's production service.
      development: __DEV__ || undefined,
    }));
    await trpcClient.devices.register.mutate({ token, platform });
  } catch (error) {
    // The next return to the app tries again.
    console.warn("[push] This phone could not be registered:", error);
  }
};

/** Tells the server where to push, if the owner has allowed it. */
export const registerDevice = async () => {
  const projectId = readProjectId();
  if (!projectId) {
    if (!hasSaidWhy) {
      hasSaidWhy = true;
      console.info(
        "[push] Off: no EAS projectId in app.config.ts (extra.eas.projectId), so Expo gives no push token."
      );
    }
    return;
  }
  registration ??= register(projectId);
  await registration;
  registration = undefined;
};

/** Must run while still signed in: the server only forgets a device for its owner. */
export const unregisterDevice = async () => {
  // One that lands after this would bring the device back.
  await registration;
  if (!token) {
    if (readProjectId()) {
      // An earlier launch may have registered it, and this one could not tell.
      throw new Error("The push token of this phone is not known");
    }
    return;
  }
  await trpcClient.devices.unregister.mutate({ token });
  token = undefined;
};
