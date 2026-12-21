import { cn } from "@rebots/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon, DownloadIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

type Tone = "paper" | "brand" | "plain";

const PILL =
  "border-ink outline-ink inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border-2 font-bold whitespace-nowrap outline-offset-4 focus-visible:outline-2 motion-safe:transition-press motion-safe:duration-150 motion-safe:ease-out";

// A press lowers the yellow pill onto its hard shadow. Where motion is reduced nothing
// moves: the shadow and the fill still change. On yellow the pill is an ink fill, and an
// ink fill never carries the hard shadow; the plain one is the quiet action next to a yellow one.
const PILL_TONE: Record<Tone, string> = {
  paper:
    "focus-visible:outline-offset-[7px] bg-brand text-ink shadow-hard fine-hover:not-active:shadow-hard-lifted active:shadow-hard-pressed motion-safe:fine-hover:not-active:-translate-0.5 motion-safe:active:translate-0.5",
  brand:
    "bg-ink text-brand fine-hover:bg-ink/85 active:bg-ink/75 motion-safe:active:translate-y-0.5",
  plain:
    "bg-card text-ink fine-hover:bg-brand active:bg-brand motion-safe:active:translate-y-0.5",
};

const PILL_SIZE = {
  compact: "min-h-11 px-4 text-sm",
  large: "min-h-12 px-6 text-base",
};

/** The macOS download. The route it links to knows where the build is published. */
export const PrimaryAction = ({
  tone = "paper",
  size = "large",
  children = "Download for macOS",
}: {
  tone?: Tone;
  size?: keyof typeof PILL_SIZE;
  children?: ReactNode;
}) => (
  <Link
    to="/download/macos"
    reloadDocument
    preload={false}
    className={cn(PILL, PILL_TONE[tone], PILL_SIZE[size])}
  >
    <DownloadIcon aria-hidden className="size-[1.125em] flex-none" />
    {children}
  </Link>
);

/** A pill that is a button, in the same family as the primary action. */
export const PillButton = ({
  tone = "plain",
  size = "compact",
  className,
  ...props
}: ComponentProps<"button"> & {
  tone?: Tone;
  size?: keyof typeof PILL_SIZE;
}) => (
  <button
    type="button"
    className={cn(PILL, PILL_TONE[tone], PILL_SIZE[size], className)}
    {...props}
  />
);

const TEXT_LINK_TONE: Record<Exclude<Tone, "plain">, string> = {
  paper: "fine-hover:bg-brand",
  brand: "fine-hover:bg-paper",
};

/** The macOS download, with the browser inbox next to it. */
export const GetStartedActions = ({
  tone = "paper",
  className,
}: {
  tone?: Exclude<Tone, "plain">;
  className?: string;
}) => (
  <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-3", className)}>
    <PrimaryAction tone={tone} />
    <Link
      to="/inbox"
      search={{ view: "needs" }}
      className={cn(
        "outline-ink -ms-3 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-semibold underline decoration-2 underline-offset-4 focus-visible:outline-2 motion-safe:transition-colors",
        TEXT_LINK_TONE[tone]
      )}
    >
      Open in your browser
      <ArrowRightIcon aria-hidden className="size-[1em] flex-none" />
    </Link>
  </div>
);
