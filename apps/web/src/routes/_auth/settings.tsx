import { createFileRoute } from "@tanstack/react-router";

import { AccountEmail } from "@/components/account-email";
import { DeleteAccount } from "@/components/delete-account";
import { DesktopNotifications } from "@/components/desktop-notifications";
import { PageHeader, PageTitle } from "@/components/page-header";
import { GUTTERS, PaneScroller } from "@/components/pane";
import { PhoneApps } from "@/components/phone-apps";
import { SignInMethods } from "@/components/sign-in-methods";
import { UsageStatistics } from "@/components/usage-statistics";
import { getSignInMethods } from "@/functions/get-sign-in-methods";

const SettingsPage = () => {
  const { methods, isDesktop } = Route.useLoaderData();

  return (
    <>
      <PageHeader>
        <PageTitle>Settings</PageTitle>
      </PageHeader>
      <PaneScroller className={GUTTERS}>
        <div className="mx-auto flex max-w-2xl flex-col gap-8 px-6 pt-3 pb-12">
          <AccountEmail />
          {methods.length > 0 && (
            <SignInMethods methods={methods} isDesktop={isDesktop} />
          )}
          <DesktopNotifications />
          <PhoneApps />
          <UsageStatistics isDesktop={isDesktop} />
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
