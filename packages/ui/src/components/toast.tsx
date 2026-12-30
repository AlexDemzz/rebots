"use client";

import { Button } from "@rebots/ui/components/button";
import {
  IconX,
  IconCircleCheck,
  IconInfoCircle,
  IconAlertTriangle,
  IconLoader2,
} from "@tabler/icons-react";
import * as ToastPrimitive from "@ui-sdk/react/toast";
import { cn } from "cn";
import * as React from "react";

// One at a time: no older notice offers an undo whose window has passed.
const oneAtATime = (toaster: typeof ToastPrimitive.toast) => {
  type Show = typeof toaster.success;
  let shownId: ReturnType<Show> | undefined;

  const only =
    (show: Show): Show =>
    (message, options) => {
      if (shownId !== undefined && shownId !== options?.id) {
        toaster.dismiss(shownId);
      }
      shownId = show(message, options);
      return shownId;
    };

  return {
    success: only(toaster.success),
    error: only(toaster.error),
    dismiss: toaster.dismiss,
    /** The queue, for the `Toaster` that shows it. */
    toaster,
  };
};

const toast = oneAtATime(ToastPrimitive.toast);

/** Notices of their own, for a second `Toaster`: pass it their `toaster`. */
const createToaster = (
  options?: Parameters<typeof ToastPrimitive.createToaster>[0]
) => oneAtATime(ToastPrimitive.createToaster(options));

function ToastRegion({
  className,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.ToastRegion>) {
  return (
    <ToastPrimitive.ToastRegion
      side="top"
      align="center"
      className={cn(
        "pointer-events-none fixed inset-x-4 top-4 bottom-auto z-50 m-0 mx-auto w-auto max-w-lg translate-none overflow-visible border-0 bg-transparent p-0 outline-none",
        className
      )}
      {...props}
    />
  );
}

function Toast({
  className,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.Toast>) {
  return (
    <ToastPrimitive.Toast
      className={cn(
        "bg-popover text-popover-foreground dark:bg-accent focus-visible:border-ring focus-visible:ring-ring/50 rounded-notice pointer-events-auto absolute inset-x-0 top-0 z-[calc(1000-var(--toast-index))] mx-auto w-fit max-w-full border shadow-lg outline-none select-none focus-visible:ring-3",
        "translate-y-(--toast-swipe-y,0px) transition duration-300 ease-out data-swiping:transition-none",
        "data-ending-style:-translate-y-full data-ending-style:opacity-0 data-starting-style:-translate-y-full data-starting-style:opacity-0",
        className
      )}
      {...props}
    />
  );
}

function ToastContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="toast-content"
      className={cn(
        "flex min-h-10 items-center gap-2 py-1.5 ps-3.5 pe-4 has-[button]:pe-1.5",
        className
      )}
      {...props}
    />
  );
}

function ToastTitle({
  className,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.ToastTitle>) {
  return (
    <ToastPrimitive.ToastTitle
      className={cn("text-sm font-medium", className)}
      {...props}
    />
  );
}

function ToastDescription({
  className,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.ToastDescription>) {
  return (
    <ToastPrimitive.ToastDescription
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

function ToastAction({
  className,
  render = <Button variant="secondary" size="sm" />,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.ToastAction>) {
  return (
    <ToastPrimitive.ToastAction
      render={render}
      className={cn("ms-1 shrink-0 rounded-full", className)}
      {...props}
    />
  );
}

function ToastClose({
  className,
  children,
  render = <Button variant="ghost" size="icon-sm" />,
  ...props
}: React.ComponentProps<typeof ToastPrimitive.ToastClose>) {
  return (
    <ToastPrimitive.ToastClose
      aria-label="Close toast"
      render={render}
      className={cn(
        "text-muted-foreground hover:text-foreground relative shrink-0 after:absolute after:-inset-2 after:content-['']",
        className
      )}
      {...props}
    >
      {children ?? <IconX aria-hidden="true" />}
    </ToastPrimitive.ToastClose>
  );
}

function ToastIcon({ type }: { type: string | undefined }) {
  let icon: React.ReactNode = null;

  if (type === "success") {
    icon = <IconCircleCheck aria-hidden="true" />;
  }

  if (type === "info") {
    icon = <IconInfoCircle aria-hidden="true" />;
  }

  if (type === "warning") {
    icon = <IconAlertTriangle aria-hidden="true" />;
  }

  if (type === "error") {
    icon = (
      <IconAlertTriangle className="text-destructive" aria-hidden="true" />
    );
  }

  if (type === "loading") {
    icon = <IconLoader2 className="animate-spin" aria-hidden="true" />;
  }

  if (!icon) {
    return null;
  }

  return (
    <span
      data-slot="toast-icon"
      className="shrink-0 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4"
    >
      {icon}
    </span>
  );
}

function Toaster({
  children,
  ...props
}: Omit<React.ComponentProps<typeof ToastPrimitive.ToastRegion>, "children"> & {
  children?: React.ReactNode;
}) {
  return (
    <>
      {children}
      <ToastRegion {...props}>
        {(toastItem) => (
          <Toast>
            <ToastContent>
              <ToastIcon type={toastItem.type} />
              <ToastTitle className="min-w-0" />
              <ToastAction />
            </ToastContent>
          </Toast>
        )}
      </ToastRegion>
    </>
  );
}

export {
  Toaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  createToaster,
  toast,
};
