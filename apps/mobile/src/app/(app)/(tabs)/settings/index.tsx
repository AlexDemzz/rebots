import { personName } from "@rebots/client/format";
import { useQuery } from "@tanstack/react-query";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Alert, Text } from "react-native";

import { Group, GroupRow } from "@/components/ui/group";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import { LAYOUT_NAME, useInboxLayout } from "@/inbox/layout";
import { authClient } from "@/lib/auth-client";
import { API_URL } from "@/lib/env";
import { useTRPC } from "@/lib/trpc";
import { askForPush, openPushSettings, usePushAccess } from "@/push/access";
import type { PushAccess } from "@/push/access";
import { useDeleteAccount } from "@/settings/delete-account";
import { SignInGroup } from "@/settings/sign-in-group";
import { signOut } from "@/settings/sign-out";

const PUSH_COPY: Record<PushAccess, { value: string; footer: string }> = {
  on: {
    value: "On",
    footer: "Each new ask sends a notification to this phone.",
  },
  off: {
    value: "Turn on",
    footer: "Get a notification on this phone for each new ask.",
  },
  blocked: {
    value: "Off",
    footer:
      "Notifications are off for Re:bots in the system settings. Tap to open them.",
  },
};

const LayoutGroup = () => {
  const router = useRouter();
  const layout = useInboxLayout();
  return (
    <Group>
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
  const trpc = useTRPC();
  const router = useRouter();
  const access = usePushAccess() ?? "off";
  const ntfy = useQuery(trpc.settings.get.queryOptions());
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
      <GroupRow
        title="ntfy"
        value={ntfy.data && (ntfy.data.ntfyTopic ? "On" : "Off")}
        accessory="chevron"
        onPress={() => router.navigate("/settings/ntfy")}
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
            Alert.alert(
              "Sign out of Re:bots?",
              "This phone stops getting notifications until you sign in again.",
              [
                { text: "Cancel", style: "cancel" },
                { text: "Sign out", style: "destructive", onPress: leave },
              ]
            )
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
  const { data } = authClient.useSession();
  const version = Constants.expoConfig?.version;
  return (
    <GroupedScreen>
      {data ? (
        <Group>
          <GroupRow
            title={personName(data.user)}
            description={data.user.email}
          />
        </Group>
      ) : null}
      <LayoutGroup />
      <NotificationsGroup />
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
