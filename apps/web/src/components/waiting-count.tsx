import { cn } from "@rebots/ui/lib/utils";
import type { ComponentProps } from "react";

export const WaitingCount = ({
  className,
  ...props
}: ComponentProps<"span">) => (
  <span
    data-slot="waiting-count"
    className={cn(
      "waiting-marker inline-grid min-w-[1.6rem] flex-none place-items-center rounded-full px-1.5 text-xs/[1.35] font-bold tabular-nums forced-color-adjust-none",
      className
    )}
    {...props}
  />
);
