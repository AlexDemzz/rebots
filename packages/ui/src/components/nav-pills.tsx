import { renderElement } from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";
import { cn } from "cn";
import * as React from "react";

/**
 * Links as plain words, with a pill behind the current one that slides to the next. The pill is
 * anchored to it, so nothing is measured. Name the row with `aria-label`.
 */
const NavPills = ({
  className,
  children,
  ...props
}: React.ComponentProps<"nav">) => (
  <nav
    data-slot="nav-pills"
    className={cn(
      "no-scrollbar scroll-fade-x @container overflow-x-auto [anchor-scope:--current-pill]",
      className
    )}
    {...props}
  >
    <ul className="before:bg-muted/70 motion-safe:before:transition-pill relative flex w-max before:absolute before:inset-y-0 before:start-[anchor(start)] before:w-[anchor-size(width)] before:rounded-full before:duration-150 before:ease-out before:[position-anchor:--current-pill]">
      {children}
    </ul>
  </nav>
);

const NavPillsItem = ({
  current,
  render,
  children,
}: {
  current: boolean;
  /** What opens it: a link, or a button. */
  render: RenderProp;
  children: React.ReactNode;
}) => {
  const item = React.useRef<HTMLLIElement>(null);

  // Not scrollIntoView, which would move the page along with the row.
  React.useEffect(() => {
    const element = item.current;
    const row = element?.closest("nav");
    if (!(current && element && row)) {
      return;
    }
    const end = element.offsetLeft + element.offsetWidth;
    row.scrollLeft = Math.min(
      Math.max(row.scrollLeft, end - row.clientWidth),
      element.offsetLeft
    );
  }, [current]);

  return (
    <li ref={item}>
      {renderElement(
        "a",
        {
          "aria-current": current ? "page" : undefined,
          "data-slot": "nav-pills-item",
          className:
            "text-muted-foreground fine-hover:text-foreground aria-[current=page]:text-foreground not-supports-[anchor-name:--a]:aria-[current=page]:bg-muted/70 focus-visible:ring-ring/60 relative flex h-7 items-center gap-1.5 rounded-full px-2.5 text-sm whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-inset aria-[current=page]:[anchor-name:--current-pill] @max-[21.5rem]:px-2",
          children,
        },
        render
      )}
    </li>
  );
};

const NavPillsCount = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    data-slot="nav-pills-count"
    className={cn(
      "text-muted-foreground/85 in-aria-[current=page]:text-muted-foreground tabular-nums",
      className
    )}
    {...props}
  />
);

export { NavPills, NavPillsCount, NavPillsItem };
