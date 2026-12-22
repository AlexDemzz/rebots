import { Button } from "@rebots/ui/components/button";
import { Kbd } from "@rebots/ui/components/kbd";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@rebots/ui/components/tooltip";
import { cn } from "cn";
import * as React from "react";

/** A row of small tools on one faint fill. Name it with `aria-label`. */
const Toolbar = ({ className, ...props }: React.ComponentProps<"fieldset">) => (
  <fieldset
    data-slot="toolbar"
    className={cn(
      "bg-foreground/5 dark:bg-foreground/7 flex h-8 w-fit flex-none items-center rounded-3xl p-0.5",
      className
    )}
    {...props}
  />
);

/** One tool. Its name and its key are in its tooltip, so an icon is enough to show it. */
const ToolbarButton = ({
  label,
  shortcut,
  size = "icon-sm",
  disabled = false,
  onClick,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "variant"> & {
  label: string;
  shortcut?: string;
}) => (
  <Tooltip delay={400}>
    <TooltipTrigger
      render={
        <Button
          variant="ghost-muted"
          size={size}
          aria-label={label}
          aria-keyshortcuts={shortcut}
          // Not `disabled`: the keyboard would skip it, and its tooltip with it.
          aria-disabled={disabled || undefined}
          onClick={disabled ? undefined : onClick}
          {...props}
        />
      }
    />
    <TooltipContent side="bottom">
      {label}
      {shortcut ? <Kbd>{shortcut}</Kbd> : null}
    </TooltipContent>
  </Tooltip>
);

const ToolbarSeparator = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    aria-hidden
    data-slot="toolbar-separator"
    className={cn("bg-foreground/12 mx-1 h-4 w-px flex-none", className)}
    {...props}
  />
);

export { Toolbar, ToolbarButton, ToolbarSeparator };
