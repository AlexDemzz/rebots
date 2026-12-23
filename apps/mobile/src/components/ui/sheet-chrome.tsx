import { Stack } from "expo-router";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";

/** What every sheet needs around its content: its color down to the screen's edge, and a grabber. */
export const SheetChrome = () => {
  const backgroundColor = String(useCSSVariable("--color-surface"));
  return (
    <>
      <Stack.Screen options={{ contentStyle: { backgroundColor } }} />
      {/* The system's own grabber exists on iOS only. */}
      {process.env.EXPO_OS === "ios" ? null : (
        <View className="bg-muted/40 absolute top-3 h-1 w-8 self-center rounded-full" />
      )}
    </>
  );
};
