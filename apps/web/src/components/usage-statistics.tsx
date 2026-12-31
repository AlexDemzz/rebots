import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@rebots/ui/components/item";
import { ItemInsetSeparator } from "@rebots/ui/components/item-inset-separator";
import { Switch } from "@rebots/ui/components/switch";
import { Link, useLoaderData } from "@tanstack/react-router";
import { useId } from "react";

import {
  switchCrashReports,
  useReportsCrashes,
} from "@/analytics/crash-consent";
import { switchUsage, useConsent } from "@/analytics/posthog";
import { COPY } from "@/analytics/question";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";

const DETAILS = "underline underline-offset-4";

const SwitchRow = ({
  title,
  body,
  isOn,
  onChange,
}: {
  title: string;
  body: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}) => {
  const id = useId();

  return (
    <Item render={<li />} size="sm">
      <ItemContent>
        <ItemTitle id={`${id}-title`}>{title}</ItemTitle>
        <ItemDescription id={`${id}-body`}>{body}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <Switch
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-body`}
          checked={isOn}
          onCheckedChange={onChange}
        />
      </ItemActions>
      <ItemInsetSeparator aria-hidden />
    </Item>
  );
};

/**
 * What the site and the desktop app may send to PostHog. The first switch is the question of the
 * cookie toast, which the desktop app doesn't ask. Nothing on a server that has no PostHog.
 */
export const UsageStatistics = ({ isDesktop }: { isDesktop: boolean }) => {
  const { posthogKey } = useLoaderData({ from: "__root__" });
  const { choice } = useConsent();
  const isReporting = useReportsCrashes();

  if (!posthogKey) {
    return null;
  }

  return (
    <section className="flex flex-col gap-4">
      <Heading>
        <HeadingTitle>{COPY.settingsTitle}</HeadingTitle>
        <HeadingDescription>
          {COPY.settingsNote}{" "}
          {isDesktop ? (
            // The app's window has no way back from a public page: this opens the browser.
            <a href="/privacy#cookies" target="_blank" className={DETAILS}>
              Details
            </a>
          ) : (
            <Link to="/privacy" hash="cookies" className={DETAILS}>
              Details
            </Link>
          )}
        </HeadingDescription>
      </Heading>
      <ItemGroup variant="card">
        <SwitchRow
          title={COPY.switchTitle}
          body={COPY.switchBody}
          isOn={choice === "granted"}
          onChange={switchUsage}
        />
        <SwitchRow
          title={COPY.crashTitle}
          body={COPY.crashBody}
          isOn={isReporting}
          onChange={switchCrashReports}
        />
      </ItemGroup>
    </section>
  );
};
