import { cn } from "@openloops/ui/lib/utils";
import type { ComponentProps } from "react";

const Heading = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    data-slot="heading"
    className={cn("flex min-w-0 flex-col gap-1.5", className)}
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
      "font-heading text-base font-medium [&:is(h1)]:text-lg",
      className
    )}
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

export { Heading, HeadingDescription, HeadingTitle };
