import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@rebots/ui/components/item";
import { Switch } from "@rebots/ui/components/switch";
import { Link, useLoaderData } from "@tanstack/react-router";
import { useId } from "react";

import { answerConsent, useConsent } from "@/analytics/posthog";
import { COPY } from "@/analytics/question";
import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";

const DETAILS = "underline underline-offset-4";

/**
 * The question of the cookie toast, in the settings. In the desktop app it is asked nowhere else.
 * Nothing on a server that counts nothing.
 */
export const UsageStatistics = ({ isDesktop }: { isDesktop: boolean }) => {
  const { posthogKey } = useLoaderData({ from: "__root__" });
  const { choice } = useConsent();
  const id = useId();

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
      <Item variant="card" size="sm">
        <ItemContent>
          <ItemTitle id={`${id}-title`}>{COPY.switchTitle}</ItemTitle>
          <ItemDescription id={`${id}-body`}>
            {isDesktop ? COPY.desktopSwitchBody : COPY.switchBody}
          </ItemDescription>
        </ItemContent>
        <ItemActions>
          <Switch
            aria-labelledby={`${id}-title`}
            aria-describedby={`${id}-body`}
            checked={choice === "granted"}
            onCheckedChange={answerConsent}
          />
        </ItemActions>
      </Item>
    </section>
  );
};
