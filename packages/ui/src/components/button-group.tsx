import { BRAND_FILL, INK_FILL, PRESS } from "@rebots/ui/components/button";
import { Separator } from "@rebots/ui/components/separator";
import { mergeProps, renderElement } from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

// The parts share one border and one hard shadow, so the whole pill lifts and presses as one.
const GROUP_PILL = cn(
  PRESS,
  "h-12 rounded-full *:data-[slot=separator]:my-0! *:data-[slot=separator]:w-0.5! [&>[data-slot]:not(:has(~[data-slot]))]:rounded-r-full! [&>[data-slot]:not([popover]):not(:has(~[data-slot]:not([popover])))]:rounded-r-full!"
);

const buttonGroupVariants = cva(
  "has-[>[data-variant=outline]]:*:data-[slot=input-group]:border-border has-[>[data-variant=outline]]:*:data-[slot=select-trigger]:border-border has-[>[data-variant=outline]]:[&>[data-slot=input-group]:has(:focus-visible)]:border-ring has-[>[data-variant=outline]]:[&>[data-slot=select-trigger]:focus-visible]:border-ring has-[>[data-variant=outline]]:[&>input]:border-border has-[>[data-variant=outline]]:[&>input:focus-visible]:border-ring flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-2 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-2xl [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
  {
    variants: {
      orientation: {
        horizontal:
          "[&>[data-slot]:not(:has(~[data-slot]))]:rounded-r-2xl! [&>[data-slot]:not([popover])]:rounded-r-none [&>[data-slot]:not([popover]):not(:has(~[data-slot]:not([popover])))]:rounded-r-2xl! [&>[data-slot]~[data-slot]:not([popover])]:rounded-l-none [&>[data-slot]~[data-slot]:not([popover])]:border-l-0",
        vertical:
          "flex-col [&>[data-slot]:not(:has(~[data-slot]))]:rounded-b-2xl! [&>[data-slot]:not([popover])]:rounded-b-none [&>[data-slot]:not([popover]):not(:has(~[data-slot]:not([popover])))]:rounded-b-2xl! [&>[data-slot]~[data-slot]:not([popover])]:rounded-t-none [&>[data-slot]~[data-slot]:not([popover])]:border-t-0",
      },
      /** `brand` and `ink` draw one pill around their `brand-segment` buttons. */
      variant: {
        default: "",
        brand: cn(
          GROUP_PILL,
          BRAND_FILL,
          "*:data-[slot=separator]:bg-ink"
        ),
        ink: cn(
          GROUP_PILL,
          INK_FILL,
          "*:data-[slot=separator]:bg-brand/35"
        ),
      },
    },
    defaultVariants: {
      orientation: "horizontal",
      variant: "default",
    },
  }
);

function ButtonGroup({
  className,
  orientation,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof buttonGroupVariants>) {
  return (
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={cn(buttonGroupVariants({ orientation, variant }), className)}
      {...props}
    />
  );
}

function ButtonGroupText({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & { render?: RenderProp }) {
  return renderElement(
    "div",
    mergeProps(
      { "data-slot": "button-group-text" },
      {
        className: cn(
          "bg-muted flex items-center gap-2 rounded-2xl border px-2.5 text-sm font-medium [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
          className
        ),
      },
      props
    ),
    render
  );
}

function ButtonGroupSeparator({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="button-group-separator"
      orientation={orientation}
      className={cn(
        "bg-input relative self-stretch data-horizontal:mx-px data-horizontal:w-auto data-vertical:my-px data-vertical:h-auto",
        className
      )}
      {...props}
    />
  );
}

export {
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  buttonGroupVariants,
};
