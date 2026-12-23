import { Stack } from "expo-router";
import { useCSSVariable } from "uniwind";

import { PLAIN_HEADER, SHEET } from "@/theme/screen-options";

export const unstable_settings = { anchor: "(tabs)" };

const AppLayout = () => {
  const background = String(useCSSVariable("--color-background"));
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
      <Stack.Screen
        name="(tabs)"
        options={{ headerShown: false, title: "Inbox" }}
      />
      <Stack.Screen name="item/[id]" options={{ title: "" }} />
      <Stack.Screen
        name="deck"
        // Swiping right answers there, so it can't also mean "back".
        options={{
          ...PLAIN_HEADER,
          headerStyle: { backgroundColor: background },
          title: "",
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="snooze/[id]"
        options={{ ...SHEET, title: "Snooze until" }}
      />
    </Stack>
  );
};

export default AppLayout;
