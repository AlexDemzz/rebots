import { Stack } from "expo-router";

import { TAB_ROOT } from "@/theme/screen-options";
import { useGroupedOptions } from "@/theme/use-grouped-options";

const SettingsLayout = () => (
  <Stack screenOptions={useGroupedOptions()}>
    <Stack.Screen name="index" options={{ ...TAB_ROOT, title: "Settings" }} />
  </Stack>
);

export default SettingsLayout;
