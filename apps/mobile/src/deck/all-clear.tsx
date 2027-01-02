import { EMPTY_COPY } from "@rebots/client/views";
import { Text, View } from "react-native";

import { LiquidRelease } from "@/components/ui/liquid-release";
import { Elsewhere } from "@/inbox/elsewhere";

/** The end of the pile. The one moment the app celebrates. */
export const AllClear = () => (
  <View className="flex-1 px-4 pb-4">
    <View className="flex-1 items-center justify-center gap-6 px-4">
      <LiquidRelease size={96} />
      <View className="items-center gap-1">
        <Text
          accessibilityRole="header"
          className="text-foreground text-xl font-medium"
        >
          {EMPTY_COPY.needs.title}
        </Text>
        <Text className="text-muted text-center text-base font-normal">
          {EMPTY_COPY.needs.body}
        </Text>
      </View>
    </View>
    <Elsewhere />
  </View>
);
