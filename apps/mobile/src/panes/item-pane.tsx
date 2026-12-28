import { cn } from "heroui-native/utils";
import { useState } from "react";
import { Platform, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-screens/experimental";

import { ITEM_BAR_HEIGHT, ItemBar } from "@/item/item-bar";
import { ItemView } from "@/item/item-view";
import { useItemTools } from "@/item/use-item-tools";

import { selectItem, useSelectedItem } from "./selected";

// It counts the tab bar at the bottom of a Duo held upright. Android's stands below the page.
const EDGES = { top: true, bottom: process.env.EXPO_OS === "ios" };
const FILL = { flex: 1 };
/** An iPad's tab bar floats at the top, and counts for nothing in what the system says is safe. */
const TOP_TABS = Platform.OS === "ios" && Platform.isPad ? 52 : 0;

const OpenItem = ({
  id,
  top,
  bottom,
}: {
  id: string;
  top: number;
  bottom: number;
}) => {
  const tools = useItemTools(id);
  return (
    <>
      {tools ? <ItemBar {...tools} /> : <View className="h-14" />}
      <ItemView
        id={id}
        paneBottom={bottom}
        headerHeight={top + ITEM_BAR_HEIGHT}
        onLeave={selectItem}
      />
    </>
  );
};

/** The ask that is open, beside the list. */
export const ItemPane = () => {
  const id = useSelectedItem();
  const { height } = useWindowDimensions();
  const [inside, setInside] = useState({ y: 0, height: 0 });
  return (
    <View className="bg-surface border-border pe-safe flex-1 border-s">
      {/* Measured itself: its margins, which are the safe area, are not in the place of what it holds. */}
      <SafeAreaView
        edges={EDGES}
        style={FILL}
        onLayout={({ nativeEvent }) => setInside(nativeEvent.layout)}
      >
        <View className={cn("flex-1", TOP_TABS > 0 && "pt-13")}>
          {id ? (
            <OpenItem
              id={id}
              top={inside.y + TOP_TABS}
              // Down to the end of the window: the keyboard covers Android's tab bar too.
              bottom={Math.max(0, height - inside.y - inside.height)}
            />
          ) : (
            <View className="flex-1 items-center justify-center p-6">
              <Text className="text-muted text-center text-base font-normal">
                Pick one from the list to open it here.
              </Text>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
};
