import type { NativeStackNavigationOptions } from "expo-router";
import { useWindowDimensions } from "react-native";
import { useCSSVariable } from "uniwind";

import { centeredTitle } from "./page-width";

/** The stack of a tab made of groups: paper behind white cards, as in the system's settings. */
export const useGroupedOptions = (): NativeStackNavigationOptions => {
  const backgroundColor = String(useCSSVariable("--color-background"));
  const { width } = useWindowDimensions();
  return {
    ...centeredTitle(width),
    headerBackButtonDisplayMode: "minimal",
    headerShadowVisible: false,
    // On iOS the bar is the system's, clear over the page.
    headerStyle:
      process.env.EXPO_OS === "ios" ? undefined : { backgroundColor },
    contentStyle: { backgroundColor },
  };
};
