import { Stack } from "expo-router";

import { useCountOpenings } from "@/analytics/openings";
import { useInboxLayout } from "@/inbox/layout";
import { PushBridge } from "@/push/push-bridge";
import { SHEET } from "@/theme/screen-options";

export const unstable_settings = { anchor: "(tabs)" };

const AppLayout = () => {
  const layout = useInboxLayout();
  useCountOpenings(layout);
  return (
    <>
      <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
        <Stack.Protected guard={layout === null}>
          <Stack.Screen
            name="choose-layout"
            options={{ headerShown: false, animation: "fade" }}
          />
        </Stack.Protected>
        <Stack.Protected guard={layout !== null}>
          <Stack.Screen
            name="(tabs)"
            options={{ headerShown: false, title: "Inbox" }}
          />
          <Stack.Screen
            name="item/[id]"
            // One at a time: an undo or a notification changes the ask in place.
            dangerouslySingular={() => "item"}
            options={{
              title: "",
              // Android draws one all the time, and the app's panes are flat.
              headerShadowVisible: process.env.EXPO_OS === "ios",
            }}
          />
          <Stack.Screen
            name="snooze/[id]"
            options={{ ...SHEET, title: "Snooze until" }}
          />
          <Stack.Screen
            name="help-improve"
            options={{ ...SHEET, title: "Help improve Re:bots" }}
          />
          <Stack.Screen
            name="allow-notifications"
            options={{ ...SHEET, title: "Notifications" }}
          />
        </Stack.Protected>
      </Stack>
      <PushBridge />
    </>
  );
};

export default AppLayout;
