import { Stack } from "expo-router";

import { TAB_ROOT } from "@/theme/screen-options";
import { useGroupedOptions } from "@/theme/use-grouped-options";

export const unstable_settings = { anchor: "index" };

const SettingsLayout = () => (
  <Stack screenOptions={useGroupedOptions()}>
    <Stack.Screen name="index" options={{ ...TAB_ROOT, title: "Settings" }} />
    <Stack.Screen name="theme" options={{ title: "Theme" }} />
    <Stack.Screen name="layout" options={{ title: "Inbox layout" }} />
  </Stack>
);

export default SettingsLayout;
