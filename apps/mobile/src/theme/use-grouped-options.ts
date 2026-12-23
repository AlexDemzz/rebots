import type { NativeStackNavigationOptions } from "expo-router";
import { useCSSVariable } from "uniwind";

/** The stack of a tab made of groups: paper behind white cards, as in the system's settings. */
export const useGroupedOptions = (): NativeStackNavigationOptions => {
  const backgroundColor = String(useCSSVariable("--color-background"));
  return {
    headerBackButtonDisplayMode: "minimal",
    headerShadowVisible: false,
    // On iOS the bar is the system's, clear over the page.
    headerStyle:
      process.env.EXPO_OS === "ios" ? undefined : { backgroundColor },
    contentStyle: { backgroundColor },
  };
};
