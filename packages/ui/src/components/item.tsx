import { Separator } from "@rebots/ui/components/separator";
import { mergeProps, renderElement } from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

/** The last row of a group never shows its separator. */
const itemGroupVariants = cva(
  "group/item-group flex w-full flex-col [&>:last-child_[data-slot=separator]]:hidden",
  {
    variants: {
      variant: {
        default: "gap-4 has-data-[size=sm]:gap-2.5 has-data-[size=xs]:gap-2",
        /** One card for all the rows. End each row with an `ItemInsetSeparator`. */
        card: "bg-card squircle-4xl overflow-clip **:data-[slot=item]:rounded-none **:data-[slot=item]:focus-visible:ring-inset",
        /** The same card on a surface that already has the tone of one. */
        muted:
          "bg-muted/50 squircle-4xl overflow-clip **:data-[slot=item]:rounded-none **:data-[slot=item]:focus-visible:ring-inset",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

function ItemGroup({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"ul"> & VariantProps<typeof itemGroupVariants>) {
  return (
    <ul
      data-slot="item-group"
      data-variant={variant}
      className={cn(itemGroupVariants({ variant }), className)}
      {...props}
    />
  );
}

function ItemSeparator({
  className,
  ...props
}: React.ComponentProps<typeof Separator>) {
  return (
    <Separator
      data-slot="item-separator"
      orientation="horizontal"
      className={cn("my-2", className)}
      {...props}
    />
  );
}

const itemVariants = cva(
  "group/item focus-visible:border-ring focus-visible:ring-ring/50 [a]:hover:bg-muted flex w-full flex-wrap items-center border text-sm transition-colors duration-100 outline-none focus-visible:ring-3 [a]:transition-colors",
  {
    variants: {
      variant: {
        default: "rounded-2xl border-transparent",
        outline: "border-border rounded-2xl",
        muted: "bg-muted/50 rounded-2xl border-transparent",
        /** Alone on a page, as one row of a `card` group. */
        card: "bg-card squircle-4xl border-transparent",
      },
      size: {
        default: "gap-3.5 px-4 py-3.5",
        sm: "gap-3.5 px-3.5 py-3",
        xs: "gap-2 px-2.5 py-2 in-data-[slot=dropdown-menu-content]:p-0 in-data-[slot=menu-content]:p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Item({
  className,
  variant = "default",
  size = "default",
  render,
  ...props
}: React.ComponentProps<"div"> & { render?: RenderProp } & VariantProps<
    typeof itemVariants
  >) {
  return renderElement(
    "div",
    mergeProps(
      { "data-slot": "item", "data-variant": variant, "data-size": size },
      {
        className: cn(itemVariants({ variant, size, className })),
      },
      props
    ),
    render
  );
}

const itemMediaVariants = cva(
  "flex shrink-0 items-center justify-center gap-2 group-has-data-[slot=item-description]/item:translate-y-0.5 group-has-data-[slot=item-description]/item:self-start in-data-[variant=card]:translate-y-0! in-data-[variant=card]:self-center! [&_svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        icon: "[&_svg:not([class*='size-'])]:size-4",
        image:
          "size-10 overflow-hidden rounded-xl group-data-[size=sm]/item:size-8 group-data-[size=xs]/item:size-6 group-data-[size=xs]/item:rounded-lg [&_img]:size-full [&_img]:object-cover",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function ItemMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof itemMediaVariants>) {
  return (
    <div
      data-slot="item-media"
      data-variant={variant}
      className={cn(itemMediaVariants({ variant, className }))}
      {...props}
    />
  );
}

function ItemContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-content"
      className={cn(
        "flex flex-1 flex-col gap-1 group-data-[size=xs]/item:gap-0.5 [&+[data-slot=item-content]]:flex-none",
        className
      )}
      {...props}
    />
  );
}

function ItemTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-title"
      className={cn(
        "flex w-fit items-center gap-2 text-sm leading-snug font-medium wrap-anywhere underline-offset-4",
        className
      )}
      {...props}
    />
  );
}

function ItemDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="item-description"
      className={cn(
        "text-muted-foreground [&>a:hover]:text-primary text-left text-sm font-normal wrap-anywhere [&>a]:underline [&>a]:underline-offset-4",
        className
      )}
      {...props}
    />
  );
}

function ItemActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-actions"
      className={cn("flex items-center gap-2", className)}
      {...props}
    />
  );
}

function ItemHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-header"
      className={cn(
        "flex basis-full items-center justify-between gap-2",
        className
      )}
      {...props}
    />
  );
}

function ItemFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="item-footer"
      className={cn(
        "flex basis-full items-center justify-between gap-2",
        className
      )}
      {...props}
    />
  );
}

export {
  Item,
  ItemMedia,
  ItemContent,
  ItemActions,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
  ItemDescription,
  ItemHeader,
  ItemFooter,
};
