import { cn } from "@openloops/ui/lib/utils";
import { mergeProps, renderElement } from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";
import type { ComponentProps } from "react";

const NavItem = ({
  className,
  render,
  ...props
}: ComponentProps<"a"> & { render?: RenderProp }) =>
  renderElement(
    "a",
    mergeProps(
      {
        className: cn(
          "text-muted-foreground focus-visible:ring-ring/50 data-[status=active]:bg-sidebar-accent data-[status=active]:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-sidebar-accent/70 [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground flex min-h-8 w-full items-center gap-2 rounded-xl px-2 text-start text-sm transition-colors outline-none focus-visible:ring-3 [&_svg]:size-4 [&_svg]:flex-none",
          className
        ),
        "data-slot": "nav-item",
      },
      props
    ),
    render
  );

export { NavItem };
