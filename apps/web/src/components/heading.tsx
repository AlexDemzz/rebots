import { cn } from "@rebots/ui/lib/utils";
import type { ComponentProps } from "react";

/** What a page or a section is. With actions they stand on the title's line, and the rest keeps the whole width. */
const Heading = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="heading"
    className={cn(
      "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1.5 *:col-span-full has-data-[slot=heading-actions]:*:data-[slot=heading-title]:col-span-1",
      className
    )}
    {...props}
  />
);

/** The logo of the thing, above its name. */
const HeadingMedia = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="heading-media"
    className={cn("mb-2.5 flex", className)}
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

/** Right after the title. A button is as high as one line of an h1, so the two are centred on each other, and on the first line of a long name. */
const HeadingActions = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="heading-actions"
    className={cn("col-span-1! flex items-center gap-2", className)}
    {...props}
  />
);

const HeadingDescription = ({ className, ...props }: ComponentProps<"p">) => (
  <p
    data-slot="heading-description"
    className={cn("text-muted-foreground text-sm", className)}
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
