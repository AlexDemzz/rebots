import { openBrowserAsync } from "expo-web-browser";
import { Linking } from "react-native";

import { toast } from "./toast";

/** A page opens over the app, so closing it leads back to the ask. An address opens the mail app. */
export const openUrl = async (url: string) => {
  try {
    await (/^https?:/iu.test(url)
      ? openBrowserAsync(url)
      : Linking.openURL(url));
  } catch {
    toast.error({ title: "Unable to open the link" });
  }
};
