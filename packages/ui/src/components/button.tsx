import { Button as ButtonPrimitive } from "@ui-sdk/react/button";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

const SPRING =
  "motion-safe:transition-press motion-safe:duration-150 motion-safe:ease-out";

// Covers the distance a button travels, so its edge never slips from under the pointer.
const HIT_AREA = "relative before:absolute before:-inset-1";

// The app's buttons: a hairline and a short ledge in one `--edge` color. A hover raises the
// button by a pixel, a press lowers it onto the page. Where motion is reduced only the ledge changes.
const RAISED = cn(
  SPRING,
  HIT_AREA,
  "border-edge shadow-raised active:shadow-none disabled:shadow-none aria-expanded:shadow-none motion-safe:active:translate-y-0.5 motion-safe:disabled:translate-y-0.5 motion-safe:aria-expanded:translate-y-0.5",
  "fine-hover:not-active:not-aria-expanded:shadow-raised-lifted motion-safe:fine-hover:not-active:not-aria-expanded:-translate-y-px"
);

const GHOST =
  "fine-hover:bg-muted fine-hover:text-foreground active:bg-foreground/10 aria-expanded:bg-muted aria-expanded:text-foreground dark:fine-hover:bg-muted/50 motion-safe:transition-colors";

// What the brand variants share: a pill, with an ink outline instead of the soft ring.
const BRAND =
  "outline-ink cursor-pointer rounded-full bg-clip-border outline-offset-4 focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-solid";

const PRESS = cn(SPRING, "border-2");

// A press lowers the yellow pill onto its hard shadow. Where motion is reduced nothing
// moves: the shadow still changes. An ink fill never carries that shadow: it would vanish.
const BRAND_FILL =
  "bg-brand text-ink border-ink shadow-hard fine-hover:not-active:shadow-hard-lifted active:shadow-hard-pressed motion-safe:fine-hover:not-active:-translate-0.5 motion-safe:active:not-aria-[haspopup]:translate-0.5";
const INK_FILL =
  "bg-ink text-brand border-ink motion-safe:active:not-aria-[haspopup]:translate-y-0.5";

const FLAT = "border-0 motion-safe:transition-colors";

const buttonVariants = cva(
  "group/button focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 inline-flex shrink-0 items-center justify-center rounded-2xl border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap outline-none select-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-50 aria-disabled:opacity-50 aria-invalid:ring-3 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: cn(RAISED, "bg-brand on-brand [--edge:var(--brand-edge)]"),
        secondary: cn(RAISED, "bg-card text-foreground dark:bg-accent"),
        ghost: GHOST,
        /** Side actions beside content that matters more. */
        "ghost-muted": cn("text-muted-foreground", GHOST),
        destructive: cn(
          RAISED,
          "bg-destructive/10 text-destructive focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [--edge:color-mix(in_oklch,var(--destructive)_45%,transparent)]"
        ),
        /** An action inside a sentence, never on a line of its own. */
        link: "text-foreground fine-hover:decoration-2 underline underline-offset-4",
        /** The main action on paper. */
        brand: cn(
          BRAND,
          PRESS,
          HIT_AREA,
          BRAND_FILL,
          "font-bold focus-visible:outline-offset-7"
        ),
        /** The main action on yellow. */
        ink: cn(
          BRAND,
          PRESS,
          INK_FILL,
          "fine-hover:bg-ink/85 active:bg-ink/75 font-bold"
        ),
        "brand-outline": cn(
          BRAND,
          PRESS,
          "border-ink bg-card text-foreground fine-hover:bg-brand fine-hover:text-ink active:bg-brand active:text-ink dark:border-foreground/50 dark:outline-foreground font-bold motion-safe:active:not-aria-[haspopup]:translate-y-0.5"
        ),
        "brand-ghost": cn(BRAND, FLAT, "fine-hover:bg-brand outline-offset-2"),
        "brand-link": cn(
          BRAND,
          FLAT,
          "fine-hover:decoration-3 rounded-sm font-semibold underline decoration-2 underline-offset-4 outline-offset-2"
        ),
        /** A small note under a main action that is also a link. */
        "brand-caption": cn(
          BRAND,
          FLAT,
          "text-muted-foreground fine-hover:text-ink fine-hover:underline rounded-sm underline-offset-4 outline-offset-2"
        ),
        /** One part of a `brand` or `ink` ButtonGroup, which draws the pill around it. */
        "brand-segment": cn(
          BRAND,
          FLAT,
          "fine-hover:bg-current/12 font-bold aria-expanded:bg-current/12"
        ),
      },
      size: {
        default:
          "h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        lg: "h-9 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xl: "h-11 gap-2 px-4 [&_svg:not([class*='size-'])]:size-[1.125em]",
        "2xl":
          "h-12 gap-2 px-6 text-base [&_svg:not([class*='size-'])]:size-[1.125em]",
        icon: "size-8",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7",
        "icon-lg": "size-9",
        "icon-2xl":
          "size-12 text-base [&_svg:not([class*='size-'])]:size-[1.125em]",
      },
    },
    compoundVariants: [
      {
        variant: "brand-outline",
        size: "default",
        // 32px high to the eye, 44px to a finger.
        className:
          "relative before:absolute before:-inset-x-1 before:-inset-y-2",
      },
      { variant: "link", className: "h-auto rounded-sm px-0 align-baseline" },
      { variant: "brand-ghost", className: "px-3" },
      { variant: "brand-caption", className: "px-0" },
      // In a list of links, body-sized and lighter.
      {
        variant: "brand-ghost",
        size: "2xl",
        className: "h-11 font-normal",
      },
      {
        variant: "brand-link",
        className:
          "gap-1.5 px-0 text-base [&_svg:not([class*='size-'])]:size-[1em]",
      },
      { variant: "brand-segment", className: "h-full" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: React.ComponentProps<typeof ButtonPrimitive> &
  VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { BRAND_FILL, Button, INK_FILL, PRESS, buttonVariants };
