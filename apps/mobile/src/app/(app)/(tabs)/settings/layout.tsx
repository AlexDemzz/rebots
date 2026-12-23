import { cn } from "heroui-native/utils";
import { ScrollView, View } from "react-native";

import { setInboxLayout, useInboxLayout } from "@/inbox/layout";
import { LayoutPicker } from "@/inbox/layout-picker";
import { isTitleLeading } from "@/theme/page-width";

const LayoutSettingsScreen = () => {
  const layout = useInboxLayout() ?? "list";
  return (
    <ScrollView
      className="bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="px-safe"
    >
      <View
        className={cn(
          "w-full max-w-lg px-5 py-4",
          !isTitleLeading && "self-center"
        )}
      >
        <LayoutPicker selected={layout} onSelect={setInboxLayout} />
      </View>
    </ScrollView>
  );
};

export default LayoutSettingsScreen;
