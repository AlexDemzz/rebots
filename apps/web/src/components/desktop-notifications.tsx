import { Button } from "@rebots/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@rebots/ui/components/item";
import { IconWorld } from "@tabler/icons-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import type { ReactNode } from "react";

import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { PlatformLogo } from "@/components/landing/platform-logos";
import { getDesktopBridge } from "@/lib/desktop";
import { DESKTOP_BUILDS, OS_NAMES } from "@/lib/downloads";
import { useDetectedPlatform } from "@/lib/use-detected-platform";
import { useNotificationAccess } from "@/lib/use-notification-access";

// The status is a live region, so a screen reader hears it change. Empty, it stays there without a gap.
const NotificationRow = ({
  icon,
  title,
  status,
  action,
}: {
  icon: ReactNode;
  title: string;
  /** Null when the button says it already. */
  status: string | null;
  action?: ReactNode;
}) => (
  <Item variant="card" size="sm" className="[--logo-knockout:var(--card)]">
    <ItemMedia>{icon}</ItemMedia>
    <ItemContent>
      <ItemTitle>{title}</ItemTitle>
      <ItemDescription className="has-[output:empty]:-mt-1">
        <output>{status}</output>
      </ItemDescription>
    </ItemContent>
    {action ? <ItemActions>{action}</ItemActions> : null}
  </Item>
);

// A system can take a notification and still not show it, so a sent test proves nothing.
const TEST_SENT =
  "Test sent. If you don't see it, check your system's notification settings and Do Not Disturb.";
const TEST_REFUSED =
  "Your system refused the test. Check its notification settings for Re:bots.";

const ACCESS_STATUS = {
  granted: "On",
  denied: "Turned off in your system settings",
  default: null,
};

const DesktopAppRow = () => {
  const platform = useDetectedPlatform();
  const os = platform ? DESKTOP_BUILDS[platform].os : null;
  const {
    data: access,
    isPending,
    refetch,
  } = useQuery({
    queryKey: ["desktop-notification-access"],
    queryFn: async () =>
      (await getDesktopBridge()?.getNotificationAccess?.()) ?? null,
  });
  const {
    data: wasSent,
    isPending: isSending,
    mutate: sendTest,
    reset,
  } = useMutation({
    mutationFn: async () =>
      (await getDesktopBridge()?.notify({
        title: "Re:bots",
        body: "Native desktop notifications work.",
      })) ?? false,
    onSettled: () => refetch(),
  });

  // The setting changes in another window, and this one stays visible meanwhile.
  useEffect(() => {
    const onFocus = () => {
      reset();
      void refetch();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refetch, reset]);

  const isOff = access === "denied";
  const status = () => {
    if (isPending) {
      return "Checking…";
    }
    if (isOff || wasSent === undefined) {
      return ACCESS_STATUS[access ?? "default"];
    }
    return wasSent ? TEST_SENT : TEST_REFUSED;
  };

  return (
    <NotificationRow
      icon={os && <PlatformLogo os={os} className="size-5" />}
      title={os ? OS_NAMES[os] : "This computer"}
      status={status()}
      action={
        <Button
          variant="secondary"
          size="sm"
          // A disabled button would lose the keyboard focus while the test is sent.
          aria-disabled={isSending}
          onClick={() => {
            if (isOff) {
              void getDesktopBridge()?.openNotificationSettings?.();
            } else if (!isSending) {
              sendTest();
            }
          }}
        >
          {isOff ? "Open settings" : "Send test"}
        </Button>
      }
    />
  );
};

const BROWSER_STATUS = {
  granted: "On",
  denied: "Blocked in this browser's site settings",
  default: null,
  unsupported: "This browser has no notifications",
};

const BrowserRow = ({ access }: { access: keyof typeof BROWSER_STATUS }) => (
  <NotificationRow
    icon={<IconWorld aria-hidden className="size-5" />}
    title="This browser"
    status={BROWSER_STATUS[access]}
    action={
      access === "default" && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => Notification.requestPermission()}
        >
          Turn on
        </Button>
      )
    }
  />
);

export const DesktopNotifications = () => {
  const access = useNotificationAccess();
  const isApp = access === "desktop-app";
  return (
    <section className="flex flex-col gap-4">
      <Heading>
        <HeadingTitle>Desktop notifications</HeadingTitle>
        <HeadingDescription>
          {isApp
            ? "For each new item, even with the window closed."
            : "For each new item, while Re:bots is open in a tab."}
        </HeadingDescription>
      </Heading>
      {isApp ? <DesktopAppRow /> : <BrowserRow access={access} />}
    </section>
  );
};
