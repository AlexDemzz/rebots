import { Button } from "@rebots/ui/components/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldTitle,
} from "@rebots/ui/components/field";

import {
  Heading,
  HeadingDescription,
  HeadingTitle,
} from "@/components/heading";
import { PlatformLogo } from "@/components/landing/platform-logos";
import { MOBILE_OSES, MOBILE_OS_NAMES, MOBILE_STORES } from "@/lib/downloads";
import type { MobileOs } from "@/lib/downloads";

const PhoneApp = ({ os }: { os: MobileOs }) => {
  const store = MOBILE_STORES[os];
  return (
    <Field orientation="horizontal" className="[--logo-knockout:var(--card)]">
      <PlatformLogo os={os} className="size-5" />
      <FieldContent>
        <FieldTitle>{MOBILE_OS_NAMES[os]}</FieldTitle>
        {store ? null : <FieldDescription>Coming soon</FieldDescription>}
      </FieldContent>
      {store ? (
        <Button
          variant="secondary"
          size="sm"
          render={
            <a
              href={store}
              target="_blank"
              rel="noreferrer"
              aria-label={`Download Re:bots for ${MOBILE_OS_NAMES[os]}`}
            />
          }
        >
          Download
        </Button>
      ) : null}
    </Field>
  );
};

/** Where phone notifications come from: the app itself, and nothing to set up here. */
export const PhoneApps = () => (
  <section className="flex flex-col gap-4">
    <Heading>
      <HeadingTitle>Re:bots on your phone</HeadingTitle>
      <HeadingDescription>
        The phone app notifies you of each new item, and you answer it there.
      </HeadingDescription>
    </Heading>
    {MOBILE_OSES.map((os) => (
      <PhoneApp key={os} os={os} />
    ))}
  </section>
);
