import { cn } from "@rebots/ui/lib/utils";
import type { ComponentProps } from "react";

/**
 * What a page or a section is: a name, a sentence under it, and what can be done. In a `Page` with
 * room for it, the actions have a column of their own, centred on the name and the sentence together.
 */
const Heading = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="heading"
    className={cn(
      "grid min-w-0 grid-cols-[minmax(0,1fr)] gap-x-6 @md/page:has-data-[slot=heading-actions]:grid-cols-[minmax(0,1fr)_auto]",
      className
    )}
    {...props}
  />
);

/** The logo of the thing, above its name. */
const HeadingMedia = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="heading-media"
    className={cn("col-span-full mb-4 flex", className)}
    {...props}
  />
);

const HeadingTitle = ({
  as: Tag = "h2",
  className,
  ...props
}: ComponentProps<"h2"> & { as?: "h1" | "h2" }) => (
  <Tag
    data-slot="heading-title"
    className={cn(
      "font-heading text-base font-medium [&:is(h1)]:text-2xl",
      className
    )}
    {...props}
  />
);

const HeadingDescription = ({ className, ...props }: ComponentProps<"p">) => (
  <p
    data-slot="heading-description"
    className={cn("text-muted-foreground mt-1.5 text-sm", className)}
    {...props}
  />
);

/** Last: under the sentence on a phone, beside both lines elsewhere. */
const HeadingActions = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="heading-actions"
    className={cn(
      "mt-4 flex items-center gap-2 @md/page:col-start-2 @md/page:row-span-2 @md/page:row-start-1 @md/page:mt-0 @md/page:self-center @md/page:[[data-slot=heading-media]~&]:row-start-2",
      className
    )}
    {...props}
  />
);

export {
  Heading,
  HeadingActions,
  HeadingDescription,
  HeadingMedia,
  HeadingTitle,
};
