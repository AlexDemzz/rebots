import { Stack } from "expo-router";

import { TAB_ROOT } from "@/theme/screen-options";

const InboxLayout = () => (
  <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
    <Stack.Screen name="index" options={{ ...TAB_ROOT, title: "Inbox" }} />
  </Stack>
);

export default InboxLayout;
