import { mergeProps, renderElement } from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

const PADDED =
  "bg-card flex flex-col gap-(--card-spacing) py-(--card-spacing) [--card-spacing:--spacing(5)] data-[size=flush]:[--card-spacing:0px] data-[size=sm]:[--card-spacing:--spacing(4)]";

const cardVariants = cva("group/card text-card-foreground", {
  variants: {
    variant: {
      default: cn(
        PADDED,
        "ring-foreground/5 dark:ring-foreground/10 overflow-hidden rounded-[min(var(--radius-4xl),24px)] text-sm shadow-sm ring-1 has-[>img:first-child]:pt-0 *:[img:first-child]:rounded-t-[min(var(--radius-4xl),24px)] *:[img:last-child]:rounded-b-[min(var(--radius-4xl),24px)]"
      ),
      /** An ink frame, for one choice among several. */
      outline: cn(PADDED, "border-ink dark:border-border rounded-3xl border-2"),
      /** An ink frame on a hard shadow, for a toast. */
      hard: cn(
        PADDED,
        "border-ink dark:border-border shadow-hard rounded-xl border-2"
      ),
      /** The `hard` frame around an app window, its corners concentric with the sheet inside. */
      window: cn(
        PADDED,
        "border-ink dark:border-border shadow-hard rounded-window border-2"
      ),
      /** Drawn paper beside the illustrations. Set `data-torn` to `head` or `foot`. */
      torn: "ticket-paper",
      /** Printed on a ticket: CardContent is its main part, CardFooter its perforated stub. */
      ticket:
        "link-ticket [--card-spacing:--spacing(6)] md:[--card-spacing:--spacing(8)]",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

function Card({
  className,
  size = "default",
  variant = "default",
  render,
  ...props
}: React.ComponentProps<"div"> & {
  render?: RenderProp;
  /** `flush` lets the content reach the frame. */
  size?: "default" | "sm" | "flush";
} & VariantProps<typeof cardVariants>) {
  return renderElement(
    "div",
    mergeProps(
      { "data-slot": "card", "data-size": size, "data-variant": variant },
      { className: cn(cardVariants({ variant }), className) },
      props
    ),
    render
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1.5 rounded-t-[min(var(--radius-4xl),24px)] px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)",
        className
      )}
      {...props}
    />
  );
}

function CardTitle({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & { render?: RenderProp }) {
  return renderElement(
    "div",
    mergeProps(
      { "data-slot": "card-title" },
      {
        className: cn(
          "font-heading text-base font-medium group-data-[variant=hard]/card:text-lg/tight group-data-[variant=hard]/card:font-semibold group-data-[variant=hard]/card:tracking-tight group-data-[variant=outline]/card:text-2xl/tight group-data-[variant=outline]/card:font-semibold group-data-[variant=outline]/card:tracking-tight",
          className
        ),
      },
      props
    ),
    render
  );
}

function CardDescription({
  className,
  render,
  ...props
}: React.ComponentProps<"div"> & { render?: RenderProp }) {
  return renderElement(
    "div",
    mergeProps(
      { "data-slot": "card-description" },
      {
        className: cn(
          "text-muted-foreground group-data-[variant=hard]/card:text-foreground group-data-[variant=outline]/card:text-foreground text-sm group-data-[variant=outline]/card:text-base",
          className
        ),
      },
      props
    ),
    render
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-content"
      className={cn(
        "group-data-[variant=ticket]/card:link-ticket-main px-(--card-spacing) group-data-[variant=ticket]/card:py-(--card-spacing)",
        className
      )}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "group-data-[variant=ticket]/card:link-ticket-stub flex items-center rounded-b-[min(var(--radius-4xl),24px)] px-(--card-spacing) group-data-[variant=ticket]/card:py-(--card-spacing) [.border-t]:pt-(--card-spacing)",
        className
      )}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
};
