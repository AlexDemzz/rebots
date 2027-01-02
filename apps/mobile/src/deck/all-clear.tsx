import { EMPTY_COPY } from "@rebots/client/views";
import { Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { Elsewhere } from "@/inbox/elsewhere";

/** The end of the pile. */
export const AllClear = () => (
  <View className="flex-1 px-4 pb-4">
    <View className="flex-1 items-center justify-center gap-6 px-4">
      <View className="bg-key size-14 items-center justify-center rounded-2xl">
        <Icon name="inbox" size={28} />
      </View>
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
