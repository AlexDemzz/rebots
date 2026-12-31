import { Stack } from "expo-router";
import { getFocusedRouteNameFromRoute } from "expo-router/react-navigation";

import { useCountOpenings } from "@/analytics/openings";
import { useInboxLayout } from "@/inbox/layout";
import { PushBridge } from "@/push/push-bridge";
import { SHEET } from "@/theme/screen-options";
import { useGroupedOptions } from "@/theme/use-grouped-options";

export const unstable_settings = { anchor: "(tabs)" };

const TAB_TITLES: Record<string, string> = {
  sources: "Sources",
  settings: "Settings",
};

/** What opens from Sources and Settings. Here and not in their tabs, so that it covers the tab bar. */
const GROUPED_PAGES = {
  "sources/connect": "Connect a bot",
  "sources/connect-address": "Add by address",
  "sources/[sourceId]/index": "",
  "sources/[sourceId]/identity": "Platform and name",
  "sources/[sourceId]/connect": "Connect another bot",
  "sources/[sourceId]/connect-address": "Add by address",
  "sources/[sourceId]/no-webhook": "No webhook",
  "sources/[sourceId]/answers": "Webhook",
  "settings/email": "Change email",
  "settings/theme": "Theme",
  "settings/layout": "Inbox layout",
};

const AppLayout = () => {
  const layout = useInboxLayout();
  useCountOpenings(layout);
  const groupedOptions = useGroupedOptions();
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
            // No header shows it: it names the back button of the page above.
            options={({ route }) => ({
              headerShown: false,
              title:
                TAB_TITLES[getFocusedRouteNameFromRoute(route) ?? ""] ??
                "Inbox",
            })}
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
          {Object.entries(GROUPED_PAGES).map(([name, title]) => (
            <Stack.Screen
              key={name}
              name={name}
              options={{ ...groupedOptions, title }}
            />
          ))}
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
