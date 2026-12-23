import Storage from "expo-sqlite/kv-store";
import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";

import { askForPush, usePushAccess } from "./access";

const DISMISSED_KEY = "rebots-notifications-card-dismissed";

/** Offers notifications beside the asks they are about. The system's own question only follows a tap here. */
export const NotificationsCard = () => {
  const access = usePushAccess();
  const [isDismissed, setIsDismissed] = useState(
    () => Storage.getItemSync(DISMISSED_KEY) !== null
  );
  if (access !== "off" || isDismissed) {
    return null;
  }
  const dismiss = () => {
    setIsDismissed(true);
    Storage.setItemSync(DISMISSED_KEY, "1");
  };
  return (
    <View className="bg-default/45 gap-3 rounded-4xl p-4">
      <View className="gap-1">
        <Text className="text-foreground text-base font-medium">
          Know when a bot needs you
        </Text>
        <Text className="text-muted text-sm leading-5 font-normal">
          Get a notification for each new ask. You can change this in Settings.
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onPress={() => {
            askForPush();
          }}
        >
          Turn on notifications
        </Button>
        <Button variant="ghost" size="sm" onPress={dismiss}>
          Not now
        </Button>
      </View>
    </View>
  );
};
