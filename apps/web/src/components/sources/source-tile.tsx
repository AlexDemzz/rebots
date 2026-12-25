import { initials } from "@rebots/client/format";
import type { SourceIdentity } from "@rebots/db/inbox-types";
import { Avatar, AvatarFallback } from "@rebots/ui/components/avatar";
import { cn } from "@rebots/ui/lib/utils";
import { PlusIcon } from "lucide-react";
import type { ComponentProps } from "react";

import { PLATFORMS } from "@/components/brand/platforms";

/** A source at a glance: its platform's logo, or two letters of its name. Always goes with the name, which screen readers read instead. */
export const SourceTile = ({
  source,
  ...props
}: { source: SourceIdentity } & Omit<
  ComponentProps<typeof Avatar>,
  "children" | "variant"
>) => {
  const platform = PLATFORMS.find(({ id }) => id === source.logo);
  return (
    <Avatar aria-hidden variant="tile" {...props}>
      <AvatarFallback>
        {platform ? (
          <span
            className={cn(
              platform.figure
                ? cn(platform.figure, "size-full")
                : cn(platform.mask, "size-[64%]"),
              "forced-colors:bg-canvas-text bg-current mask-contain mask-center mask-no-repeat"
            )}
          />
        ) : (
          initials(source.name)
        )}
      </AvatarFallback>
    </Avatar>
  );
};

/** Stands where a bot that has no name yet will show its logo. */
export const NewBotTile = ({
  size,
}: Pick<ComponentProps<typeof Avatar>, "size">) => (
  <Avatar aria-hidden variant="tile" size={size}>
    <AvatarFallback>
      <PlusIcon className="size-[64%]" />
    </AvatarFallback>
  </Avatar>
);
