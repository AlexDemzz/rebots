import { Stack } from "expo-router";
import { View } from "react-native";

import { ItemButtons } from "./item-buttons";
import type { ItemTools } from "./use-item-tools";

/**
 * Buttons of our own: with Stack.Toolbar.Button, Android kept the views of every ask that was
 * opened, about 1.3 MB each, for as long as the app ran.
 */
export const ItemToolbar = (tools: ItemTools) => (
  <Stack.Toolbar asChild placement="right">
    <View className="flex-row items-center">
      <ItemButtons {...tools} />
    </View>
  </Stack.Toolbar>
);
