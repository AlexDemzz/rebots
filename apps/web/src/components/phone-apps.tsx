import { Button } from "@rebots/ui/components/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@rebots/ui/components/item";
import { ItemInsetSeparator } from "@rebots/ui/components/item-inset-separator";

import { count } from "@/analytics/posthog";
import { Heading, HeadingTitle } from "@/components/heading";
import { PlatformLogo } from "@/components/landing/platform-logos";
import { MOBILE_BETAS, MOBILE_OSES, MOBILE_OS_NAMES } from "@/lib/downloads";
import type { MobileOs } from "@/lib/downloads";

const PhoneApp = ({ os }: { os: MobileOs }) => {
  const beta = MOBILE_BETAS[os];
  return (
    <Item render={<li />} size="sm" className="[--logo-knockout:var(--card)]">
      <ItemMedia>
        <PlatformLogo os={os} className="size-5" />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{MOBILE_OS_NAMES[os]}</ItemTitle>
        {beta ? null : <ItemDescription>Coming soon</ItemDescription>}
      </ItemContent>
      {beta ? (
        <ItemActions>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (!beta.group) {
                count("download_started", { system: os });
              }
            }}
            render={
              <a
                // The download page has the two steps of a beta with a group.
                href={beta.group ? "/download" : beta.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`Join the ${MOBILE_OS_NAMES[os]} beta`}
              />
            }
          >
            Join the beta
          </Button>
        </ItemActions>
      ) : null}
      <ItemInsetSeparator aria-hidden />
    </Item>
  );
};

/** Where phone notifications come from: the app itself, and nothing to set up here. */
export const PhoneApps = () => (
  <section className="flex flex-col gap-4">
    <Heading>
      <HeadingTitle>Re:bots on your phone</HeadingTitle>
    </Heading>
    <ItemGroup variant="card">
      {MOBILE_OSES.map((os) => (
        <PhoneApp key={os} os={os} />
      ))}
    </ItemGroup>
  </section>
);
