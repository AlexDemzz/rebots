import { Button } from "@rebots/ui/components/button";
import { Separator } from "@rebots/ui/components/separator";
import { createFileRoute } from "@tanstack/react-router";

import { DeleteAccount } from "@/components/delete-account";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { PageHeader, PageTitle } from "@/components/page-header";
import { GUTTERS, PaneScroller } from "@/components/pane";
import { PhoneApps } from "@/components/phone-apps";
import { SignInMethods } from "@/components/sign-in-methods";
import { getSignInMethods } from "@/functions/get-sign-in-methods";
import { getDesktopBridge } from "@/lib/desktop";
import { toast } from "@/lib/toast";
import { useNotificationAccess } from "@/lib/use-notification-access";
import type { NotificationAccess } from "@/lib/use-notification-access";

const PermissionStatus = ({
  permission,
  onRequest,
  onTestDesktop,
}: {
  permission: NotificationAccess;
  onRequest: () => void;
  onTestDesktop: () => void;
}) => {
  switch (permission) {
    case "desktop-app": {
      return (
        <div className="flex items-center gap-3">
          <p className="text-success text-sm">
            Active in the Re:bots desktop app.
          </p>
          <Button variant="secondary" size="sm" onClick={onTestDesktop}>
            Send test
          </Button>
        </div>
      );
    }
    case "granted": {
      return <p className="text-success text-sm">Enabled in this browser.</p>;
    }
    case "denied": {
      return (
        <p className="text-muted-foreground text-xs">
          Blocked in this browser&apos;s site settings.
        </p>
      );
    }
    case "unsupported": {
      return (
        <p className="text-muted-foreground text-sm">
          This browser has no notifications.
        </p>
      );
    }
    default: {
      return (
        <Button variant="secondary" className="self-start" onClick={onRequest}>
          Turn on
        </Button>
      );
    }
  }
};

const DesktopNotifications = () => {
  const permission = useNotificationAccess();
  return (
    <section className="flex flex-col gap-3">
      <Heading>
        <HeadingTitle>Desktop notifications</HeadingTitle>
        <HeadingDescription>
          {permission === "desktop-app"
            ? "Each new item raises a notification of your system for as long as Re:bots runs, its window closed or not."
            : "New items raise a system notification while Re:bots is open in a tab."}
        </HeadingDescription>
      </Heading>
      <PermissionStatus
        permission={permission}
        onRequest={() => Notification.requestPermission()}
        onTestDesktop={async () => {
          const ok = await getDesktopBridge()?.notify({
            title: "Re:bots",
            body: "Native desktop notifications work.",
          });
          if (!ok) {
            toast.error("Check system notification permissions for Re:bots.");
          }
        }}
      />
    </section>
  );
};

const SettingsPage = () => {
  const { methods, isDesktop } = Route.useLoaderData();

  return (
    <>
      <PageHeader>
        <PageTitle>Settings</PageTitle>
      </PageHeader>
      <PaneScroller className={GUTTERS}>
        <div className="mx-auto flex max-w-2xl flex-col gap-8 px-6 pt-3 pb-12">
          <PhoneApps />
          <Separator />
          <DesktopNotifications />
          <Separator />
          {methods.length > 0 && (
            <>
              <SignInMethods methods={methods} isDesktop={isDesktop} />
              <Separator />
            </>
          )}
          <DeleteAccount />
        </div>
      </PaneScroller>
    </>
  );
};

export const Route = createFileRoute("/_auth/settings")({
  loader: () => getSignInMethods(),
  component: SettingsPage,
});
