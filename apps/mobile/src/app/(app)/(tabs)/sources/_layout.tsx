import { Stack } from "expo-router";

import { TAB_ROOT } from "@/theme/screen-options";

const SourcesLayout = () => (
  <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
    <Stack.Screen name="index" options={{ ...TAB_ROOT, title: "Sources" }} />
  </Stack>
);

export default SourcesLayout;
