import { Stack } from "expo-router";

import { SHEET } from "@/theme/screen-options";

export const unstable_settings = { anchor: "(tabs)" };

const AppLayout = () => (
  <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    <Stack.Screen name="item/[id]" options={{ title: "" }} />
    <Stack.Screen
      name="snooze/[id]"
      options={{ ...SHEET, title: "Snooze until" }}
    />
  </Stack>
);

export default AppLayout;
