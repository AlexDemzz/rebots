import { ScrollView, View } from "react-native";

import { setInboxLayout, useInboxLayout } from "@/inbox/layout";
import { LayoutPicker } from "@/inbox/layout-picker";

const LayoutSettingsScreen = () => {
  const layout = useInboxLayout() ?? "list";
  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="px-safe"
    >
      <View className="w-full max-w-lg self-center px-5 py-4">
        <LayoutPicker selected={layout} onSelect={setInboxLayout} />
      </View>
    </ScrollView>
  );
};

export default LayoutSettingsScreen;
