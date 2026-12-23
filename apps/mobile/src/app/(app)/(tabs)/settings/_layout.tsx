import { Stack } from "expo-router";

import { TAB_ROOT } from "@/theme/screen-options";

const SettingsLayout = () => (
  <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
    <Stack.Screen name="index" options={{ ...TAB_ROOT, title: "Settings" }} />
  </Stack>
);

export default SettingsLayout;
