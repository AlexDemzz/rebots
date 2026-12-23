import { Text, View } from "react-native";

import { LiquidRelease } from "@/components/ui/liquid-release";

/** The end of the pile. The one moment the app celebrates. */
export const AllClear = () => (
  <View className="flex-1 items-center justify-center gap-6 px-8">
    <LiquidRelease size={96} />
    <View className="items-center gap-1">
      <Text
        accessibilityRole="header"
        className="text-foreground text-xl font-medium"
      >
        All clear
      </Text>
      <Text className="text-muted text-center text-base font-normal">
        Nothing needs you. New asks from your bots land here.
      </Text>
    </View>
  </View>
);
