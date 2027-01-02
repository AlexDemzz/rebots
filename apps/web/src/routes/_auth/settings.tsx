import { createFileRoute } from "@tanstack/react-router";

import { AccountEmail } from "@/components/account-email";
import { DeleteAccount } from "@/components/delete-account";
import { DesktopNotifications } from "@/components/desktop-notifications";
import { Heading, HeadingTitle } from "@/components/heading";
import { Page } from "@/components/page";
import { PhoneApps } from "@/components/phone-apps";
import { SignInMethods } from "@/components/sign-in-methods";
import { UsageStatistics } from "@/components/usage-statistics";
import { getSignInMethods } from "@/functions/get-sign-in-methods";

const SettingsPage = () => {
  const { methods, isDesktop } = Route.useLoaderData();

  return (
    <Page>
      <Heading>
        <HeadingTitle as="h1">Settings</HeadingTitle>
      </Heading>
      <AccountEmail />
      {methods.length > 0 && (
        <SignInMethods methods={methods} isDesktop={isDesktop} />
      )}
      <DesktopNotifications />
      <PhoneApps />
      <UsageStatistics isDesktop={isDesktop} />
      <DeleteAccount />
    </Page>
  );
};

export const Route = createFileRoute("/_auth/settings")({
  loader: () => getSignInMethods(),
  component: SettingsPage,
});
