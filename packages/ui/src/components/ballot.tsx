import { mergeProps, renderElement } from "@ui-sdk/react/primitive";
import type { RenderProp } from "@ui-sdk/react/primitive";
import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import * as React from "react";

/** Every answer to one question, as a single framed list. Put a `Kbd` first in each row. */
const Ballot = ({ className, ...props }: React.ComponentProps<"ul">) => (
  <ul
    data-slot="ballot"
    className={cn(
      "divide-hairline border-hairline bg-muted/35 dark:bg-muted/45 w-full divide-y overflow-clip rounded-4xl border text-sm",
      className
    )}
    {...props}
  />
);

const BallotItem = ({ className, ...props }: React.ComponentProps<"li">) => (
  <li data-slot="ballot-item" className={cn("min-w-0", className)} {...props} />
);

const ballotChoiceVariants = cva(
  "focus-visible:ring-ring/60 flex min-h-11 w-full items-center gap-3 px-3 py-2 text-start outline-none select-none focus-visible:ring-3 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50 motion-safe:transition-colors",
  {
    variants: {
      variant: {
        default:
          "fine-hover:bg-muted active:bg-foreground/10 **:data-[slot=kbd]:bg-foreground/8",
        /** The answer the bot leans to. Its key is the one yellow thing in the list. */
        suggested:
          "bg-muted/60 fine-hover:bg-muted active:bg-foreground/10 **:data-[slot=kbd]:bg-brand **:data-[slot=kbd]:text-ink font-medium **:data-[slot=kbd]:font-semibold",
        danger:
          "text-destructive fine-hover:bg-destructive/10 active:bg-destructive/20 focus-visible:ring-destructive/70 **:data-[slot=kbd]:bg-foreground/8",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

/** A button. Pass a link through `render` for an answer that is given elsewhere. */
const BallotChoice = ({
  className,
  variant = "default",
  render,
  ...props
}: React.ComponentProps<"button"> & {
  render?: RenderProp;
} & VariantProps<typeof ballotChoiceVariants>) =>
  renderElement(
    "button",
    mergeProps(
      {
        "data-slot": "ballot-choice",
        "data-variant": variant,
        type: render ? undefined : "button",
      },
      { className: cn(ballotChoiceVariants({ variant }), className) },
      props
    ),
    render
  );

const BallotLabel = ({ className, ...props }: React.ComponentProps<"span">) => (
  <span
    data-slot="ballot-label"
    className={cn("min-w-0 flex-1", className)}
    {...props}
  />
);

/** The row for an answer in one's own words. The row is the field, so it shows the focus. */
const BallotReply = ({ className, ...props }: React.ComponentProps<"form">) => (
  <form
    data-slot="ballot-reply"
    className={cn(
      "focus-within:bg-muted/50 has-[textarea:focus]:ring-ring/60 **:data-[slot=kbd]:bg-foreground/8 flex flex-wrap items-end gap-x-2 rounded-b-4xl px-3 py-1.5 has-[textarea:focus]:ring-2 has-[textarea:focus]:ring-inset",
      className
    )}
    {...props}
  />
);

const BallotReplyLabel = ({
  className,
  htmlFor,
  ...props
}: React.ComponentProps<"label">) => (
  <label
    data-slot="ballot-reply-label"
    htmlFor={htmlFor}
    className={cn(
      "flex h-9 flex-none items-center gap-3 self-start select-none md:h-8",
      className
    )}
    {...props}
  />
);

const BallotReplyInput = ({
  className,
  ...props
}: React.ComponentProps<"textarea">) => (
  <textarea
    data-slot="ballot-reply-input"
    rows={1}
    className={cn(
      "placeholder:text-muted-foreground field-sizing-content max-h-[12lh] min-w-0 flex-1 basis-40 resize-none bg-transparent py-1.5 text-base outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
      className
    )}
    {...props}
  />
);

export {
  Ballot,
  BallotChoice,
  BallotItem,
  BallotLabel,
  BallotReply,
  BallotReplyInput,
  BallotReplyLabel,
};
