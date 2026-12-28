import { Input as InputPrimitive } from "@ui-sdk/react/input";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

const inputVariants = cva("", {
  variants: {
    variant: {
      default: "border-transparent",
      /** On a card or in a dialog, where the fill alone is too faint. */
      outline: "border-foreground/45",
    },
  },
  defaultVariants: { variant: "default" },
});

function Input({
  className,
  type,
  variant,
  ...props
}: React.ComponentProps<typeof InputPrimitive> &
  VariantProps<typeof inputVariants>) {
  return (
    <InputPrimitive
      type={type}
      className={cn(
        "bg-input/50 file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 h-8 w-full min-w-0 rounded-2xl border px-2.5 py-1 text-base transition-[color,box-shadow] duration-200 outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:ring-3 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:ring-3 md:text-sm",
        inputVariants({ variant }),
        className
      )}
      {...props}
    />
  );
}

export { Input };
