import { useRouter } from "expo-router";
import Storage from "expo-sqlite/kv-store";
import { useEffect } from "react";

import { usePushAccess } from "./access";

const OFFERED_KEY = "rebots-notifications-offered";

/**
 * Opens the sheet that offers notifications, once per phone, over the first inbox it shows: right
 * after the layout is chosen. The system asks only once, so its own question waits for a yes there.
 */
export const useOfferNotifications = () => {
  const router = useRouter();
  const access = usePushAccess();
  useEffect(() => {
    if (access === "off" && Storage.getItemSync(OFFERED_KEY) === null) {
      Storage.setItemSync(OFFERED_KEY, "1");
      router.push("/allow-notifications");
    }
  }, [access, router]);
};
