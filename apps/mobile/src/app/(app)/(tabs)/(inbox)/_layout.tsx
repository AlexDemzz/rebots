import { Stack } from "expo-router";
import { View } from "react-native";

import { ItemPane } from "@/panes/item-pane";
import { useFold } from "@/panes/use-fold";
import { usePanes } from "@/panes/use-panes";
import { TAB_ROOT } from "@/theme/screen-options";

const InboxLayout = () => {
  const { isWide, listWidth } = usePanes();
  useFold(isWide);
  return (
    <View className="flex-1 flex-row">
      <View style={isWide ? { width: listWidth } : { flex: 1 }}>
        <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
          <Stack.Screen
            name="index"
            options={{ ...TAB_ROOT, title: "Inbox" }}
          />
        </Stack>
      </View>
      {isWide ? <ItemPane /> : null}
    </View>
  );
};

export default InboxLayout;
