import { View } from "react-native";

import { ItemButtons } from "./item-buttons";
import { ItemHeading } from "./item-heading";
import type { ItemTools } from "./use-item-tools";

export const ITEM_BAR_HEIGHT = 56;

/** The bar of the ask beside the list. The system's own bars belong to whole pages. */
export const ItemBar = (tools: ItemTools) => (
  <View className="h-14 w-full max-w-168 flex-row items-center gap-1 self-center ps-4 pe-1">
    <View className="flex-1 flex-row">
      <ItemHeading
        source={tools.item.source}
        bot={tools.item.bot}
        createdAt={tools.item.createdAt}
      />
    </View>
    <ItemButtons {...tools} />
  </View>
);
