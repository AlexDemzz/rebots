import { useQuery } from "@tanstack/react-query";
import { NativeTabs } from "expo-router/native-tabs";
import { useCSSVariable } from "uniwind";

import { useTRPC } from "@/lib/trpc";

const TabLayout = () => {
  const trpc = useTRPC();
  const { data: waiting = 0 } = useQuery(
    trpc.inbox.counts.queryOptions(undefined, {
      select: (counts) => counts.needs,
      refetchInterval: 15_000,
    })
  );
  const [surface, foreground, muted, fill, gray] = useCSSVariable([
    "--color-surface",
    "--color-foreground",
    "--color-muted",
    "--color-default",
    "--color-brand-muted-foreground",
  ]).map(String);

  return (
    <NativeTabs
      // Android and iOS 18. From iOS 26 the system draws the bar from what lies behind it.
      backgroundColor={surface}
      tintColor={foreground}
      iconColor={{ default: muted, selected: foreground }}
      labelStyle={{
        default: { color: muted, fontFamily: "Geist-Medium" },
        selected: { color: foreground, fontFamily: "Geist-Medium" },
      }}
      indicatorColor={fill}
      // A count is gray: orange is for the unread marker. The same dark gray in both schemes,
      // because iOS always writes a badge in white.
      badgeBackgroundColor={gray}
      badgeTextColor="#ffffff"
      minimizeBehavior="onScrollDown"
    >
      <NativeTabs.Trigger name="(inbox)">
        <NativeTabs.Trigger.Icon
          sf={{ default: "tray", selected: "tray.fill" }}
          md="inbox"
        />
        <NativeTabs.Trigger.Label>Inbox</NativeTabs.Trigger.Label>
        {/* `hidden` does nothing on a badge that holds text. */}
        {waiting > 0 ? (
          <NativeTabs.Trigger.Badge>
            {waiting > 99 ? "99+" : String(waiting)}
          </NativeTabs.Trigger.Badge>
        ) : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="sources">
        <NativeTabs.Trigger.Icon
          sf={{
            default: "square.stack.3d.up",
            selected: "square.stack.3d.up.fill",
          }}
          md="hub"
        />
        <NativeTabs.Trigger.Label>Sources</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon
          sf={{ default: "gearshape", selected: "gearshape.fill" }}
          md="settings"
        />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
};

export default TabLayout;
