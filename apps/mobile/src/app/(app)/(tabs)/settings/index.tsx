import Constants from "expo-constants";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Text } from "react-native";

import { ConsentGroup } from "@/analytics/consent-group";
import { confirm } from "@/components/ui/confirm";
import { Group, GroupRow } from "@/components/ui/group";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import { LAYOUT_NAME, useInboxLayout } from "@/inbox/layout";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/env";
import { askForPush, openPushSettings, usePushAccess } from "@/push/access";
import type { PushAccess } from "@/push/access";
import { useDeleteAccount } from "@/settings/delete-account";
import { SignInGroup } from "@/settings/sign-in-group";
import { signOut } from "@/settings/sign-out";
import { COLOR_THEME_NAME, useColorTheme } from "@/theme/color-theme";

const PUSH_COPY: Record<PushAccess, { value: string; footer: string }> = {
  on: {
    value: "On",
    footer: "Each new ask sends a notification to this device.",
  },
  off: {
    value: "Turn on",
    footer: "Get a notification on this device for each new ask.",
  },
  blocked: {
    value: "Off",
    footer:
      "Notifications are off for Re:bots in the system settings. Tap to open them.",
  },
};

const LookGroup = () => {
  const router = useRouter();
  const layout = useInboxLayout();
  const theme = useColorTheme();
  return (
    <Group>
      <GroupRow
        title="Theme"
        value={COLOR_THEME_NAME[theme]}
        accessory="chevron"
        onPress={() => router.navigate("/settings/theme")}
      />
      <GroupRow
        title="Inbox layout"
        value={layout ? LAYOUT_NAME[layout] : undefined}
        accessory="chevron"
        onPress={() => router.navigate("/settings/layout")}
      />
    </Group>
  );
};

const NotificationsGroup = () => {
  const access = usePushAccess() ?? "off";
  const { value, footer } = PUSH_COPY[access];
  return (
    <Group title="Notifications" footer={footer}>
      <GroupRow
        title="New asks"
        value={value}
        valueTone={access === "off" ? "default" : "muted"}
        accessory={access === "off" ? undefined : "open"}
        accessibilityHint={
          access === "off" ? undefined : "Opens the system settings"
        }
        onPress={() => {
          if (access === "off") {
            askForPush();
          } else {
            openPushSettings();
          }
        }}
      />
    </Group>
  );
};

const LINKS = [
  { title: "Website", path: "/" },
  { title: "Terms", path: "/terms" },
  { title: "Privacy", path: "/privacy" },
] as const;

const SessionGroup = () => {
  const [isLeaving, setIsLeaving] = useState(false);
  const account = useDeleteAccount();
  const leave = async () => {
    setIsLeaving(true);
    await signOut();
  };
  return (
    <>
      <Group>
        <GroupRow
          title={isLeaving ? "Signing out…" : "Sign out"}
          isDisabled={isLeaving}
          onPress={() =>
            confirm({
              title: "Sign out of Re:bots?",
              message:
                "This device stops getting notifications until you sign in again.",
              cancel: "Cancel",
              action: "Sign out",
              isDestructive: true,
              onConfirm: leave,
            })
          }
        />
      </Group>
      <Group footer="Erases your sources, your items, your answers and your sign-in.">
        <GroupRow
          tone="danger"
          title={account.isDeleting ? "Deleting…" : "Delete account"}
          isDisabled={account.isDeleting}
          onPress={() => account.ask()}
        />
      </Group>
    </>
  );
};

const SettingsScreen = () => {
  const router = useRouter();
  const { data } = authClient.useSession();
  const version = Constants.expoConfig?.version;
  return (
    <GroupedScreen>
      {data ? (
        <Group>
          {/* Without one, `personName` would only repeat the address. */}
          {data.user.name ? <GroupRow title={data.user.name} /> : null}
          <GroupRow
            title="Email"
            value={data.user.email}
            accessory="chevron"
            accessibilityHint="Changes it"
            onPress={() => router.navigate("/settings/email")}
          />
        </Group>
      ) : null}
      <LookGroup />
      <NotificationsGroup />
      <ConsentGroup />
      {data ? <SignInGroup email={data.user.email} /> : null}
      <Group title="About">
        {LINKS.map(({ title, path }) => (
          <GroupRow
            key={path}
            kind="link"
            title={title}
            accessory="open"
            onPress={() => {
              WebBrowser.openBrowserAsync(`${API_URL}${path}`);
            }}
          />
        ))}
      </Group>
      <SessionGroup />
      {version ? (
        <Text className="text-muted text-center text-sm font-normal">
          Re:bots {version}
        </Text>
      ) : null}
    </GroupedScreen>
  );
};

export default SettingsScreen;
