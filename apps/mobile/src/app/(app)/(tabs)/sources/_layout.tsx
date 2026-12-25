import { Stack } from "expo-router";

import { TAB_ROOT } from "@/theme/screen-options";
import { useGroupedOptions } from "@/theme/use-grouped-options";

export const unstable_settings = { anchor: "index" };

const SourcesLayout = () => (
  <Stack screenOptions={useGroupedOptions()}>
    <Stack.Screen name="index" options={{ ...TAB_ROOT, title: "Sources" }} />
    <Stack.Screen name="connect" options={{ title: "Connect a bot" }} />
    <Stack.Screen
      name="connect-address"
      options={{ title: "Add by address" }}
    />
    <Stack.Screen name="[sourceId]/index" options={{ title: "" }} />
    <Stack.Screen
      name="[sourceId]/identity"
      options={{ title: "Platform and name" }}
    />
    <Stack.Screen
      name="[sourceId]/connect"
      options={{ title: "Connect another bot" }}
    />
    <Stack.Screen
      name="[sourceId]/connect-address"
      options={{ title: "Add by address" }}
    />
    <Stack.Screen name="[sourceId]/answers" options={{ title: "Answers" }} />
    <Stack.Screen
      name="[sourceId]/routine"
      options={{ title: "Routine instructions" }}
    />
    <Stack.Screen
      name="[sourceId]/deliveries"
      options={{ title: "Recent deliveries" }}
    />
  </Stack>
);

export default SourcesLayout;
