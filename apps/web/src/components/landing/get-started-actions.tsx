import { cn } from "@rebots/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import { ArrowRightIcon, ChevronDownIcon, DownloadIcon } from "lucide-react";
import { useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import {
  DESKTOP_BUILDS,
  DESKTOP_PLATFORMS,
  OS_NAMES,
  downloadPath,
} from "@/lib/downloads";
import type { DesktopPlatform } from "@/lib/downloads";
import { useDetectedPlatform } from "@/lib/use-detected-platform";

import { PlatformLogo } from "./platform-logos";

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
    "bg-card text-foreground fine-hover:bg-brand fine-hover:text-ink active:bg-brand active:text-ink dark:border-foreground/50 dark:outline-foreground motion-safe:active:translate-y-0.5",
};

const PILL_SIZE = {
  compact: "min-h-11 px-4 text-sm",
  large: "min-h-12 px-6 text-base",
};

const DownloadLink = ({
  platform,
  children,
  ...props
}: Omit<ComponentProps<"a">, "href"> & {
  platform: DesktopPlatform;
}) => (
  <a href={downloadPath(platform)} {...props}>
    {children}
  </a>
);

const MENU_ITEM =
  "focus:bg-brand flex min-h-11 cursor-pointer items-center gap-3 rounded-full px-3.5 text-base font-medium outline-none select-none [--logo-knockout:var(--card)] focus:[--logo-knockout:var(--brand)]";

/** A pill to the page with every build. It names no system, so it holds for any visitor. */
export const DownloadPageLink = ({
  tone = "paper",
  size = "large",
}: {
  tone?: Tone;
  size?: keyof typeof PILL_SIZE;
}) => (
  <Link to="/download" className={cn(PILL, PILL_TONE[tone], PILL_SIZE[size])}>
    <DownloadIcon aria-hidden className="size-[1.125em] flex-none" />
    Download
  </Link>
);

/** One pill that downloads a given build. */
export const BuildLink = ({
  platform,
  tone = "paper",
  size = "large",
  children,
}: {
  platform: DesktopPlatform;
  tone?: Tone;
  size?: keyof typeof PILL_SIZE;
  children: ReactNode;
}) => (
  <DownloadLink
    platform={platform}
    className={cn(PILL, PILL_TONE[tone], PILL_SIZE[size])}
  >
    <DownloadIcon aria-hidden className="size-[1.125em] flex-none" />
    {children}
  </DownloadLink>
);

/** One pill that downloads the build for the visitor's system, once it is known. */
export const PrimaryAction = ({
  size = "large",
}: {
  size?: keyof typeof PILL_SIZE;
}) => {
  const platform = useDetectedPlatform();
  if (!platform) {
    return <DownloadPageLink size={size} />;
  }
  return (
    <BuildLink platform={platform} size={size}>
      Download for {OS_NAMES[DESKTOP_BUILDS[platform].os]}
    </BuildLink>
  );
};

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

type SplitTone = Exclude<Tone, "plain">;

// The halves share one border and one hard shadow, so the whole pill lifts and presses
// as one; the half under the pointer darkens to say which one it is.
const SPLIT_TONE: Record<SplitTone, { pill: string; half: string }> = {
  paper: {
    pill: "bg-brand text-ink shadow-hard [--logo-knockout:var(--brand)] fine-hover:not-active:shadow-hard-lifted active:shadow-hard-pressed motion-safe:fine-hover:not-active:-translate-0.5 motion-safe:active:translate-0.5",
    half: "border-ink fine-hover:bg-ink/8 aria-expanded:bg-ink/8",
  },
  brand: {
    pill: "bg-ink text-brand [--logo-knockout:var(--ink)] motion-safe:active:translate-y-0.5",
    half: "border-brand/35 fine-hover:bg-brand/15 active:bg-brand/25 aria-expanded:bg-brand/15",
  },
};

const HALF =
  "outline-ink inline-flex cursor-pointer items-center justify-center gap-2 outline-offset-4 focus-visible:outline-2 motion-safe:transition-colors";

/**
 * The download for the visitor's system, with every other build one click away. While the
 * system isn't known (on the server, on a phone, on an unknown system) it is `fallback`,
 * by default a pill to the page with every build.
 */
export const DownloadButton = ({
  tone = "paper",
  fallback,
}: {
  tone?: SplitTone;
  fallback?: ReactNode;
}) => {
  const detected = useDetectedPlatform();
  // The menu hangs from the whole pill, not from the chevron that opens it.
  const [pill, setPill] = useState<HTMLDivElement | null>(null);

  if (!detected) {
    return fallback === undefined ? <DownloadPageLink tone={tone} /> : fallback;
  }
  const { os } = DESKTOP_BUILDS[detected];

  return (
    <div
      ref={setPill}
      className={cn(
        "border-ink motion-safe:transition-press inline-flex min-h-12 items-stretch rounded-full border-2 text-base font-bold whitespace-nowrap motion-safe:duration-150 motion-safe:ease-out",
        SPLIT_TONE[tone].pill
      )}
    >
      <DownloadLink
        platform={detected}
        className={cn(HALF, SPLIT_TONE[tone].half, "rounded-s-full ps-6 pe-5")}
      >
        <PlatformLogo os={os} className="size-[1.125em] flex-none" />
        Download for {OS_NAMES[os]}
      </DownloadLink>
      <Menu>
        <MenuTrigger
          aria-label="Other downloads"
          className={cn(
            HALF,
            SPLIT_TONE[tone].half,
            "rounded-e-full border-s-2 ps-3 pe-4"
          )}
        >
          <ChevronDownIcon
            aria-hidden
            className="size-[1.125em] flex-none in-aria-expanded:rotate-180 motion-safe:transition-transform"
          />
        </MenuTrigger>
        <MenuContent
          anchor={pill}
          align="start"
          sideOffset={10}
          collisionPadding={16}
          className="border-ink bg-card text-ink shadow-hard data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 min-w-[max(var(--anchor-width),18rem)] origin-(--transform-origin) rounded-3xl border-2 p-1.5 duration-100 outline-none"
        >
          {DESKTOP_PLATFORMS.map((platform) => {
            const build = DESKTOP_BUILDS[platform];
            return (
              <MenuItem
                key={platform}
                render={<DownloadLink platform={platform} />}
                className={MENU_ITEM}
              >
                <PlatformLogo os={build.os} className="size-4.5" />
                <span className="whitespace-nowrap">
                  {OS_NAMES[build.os]}
                  {"variant" in build ? ` · ${build.variant}` : null}
                </span>
                <span className="text-ink/60 ms-auto ps-6 text-xs tracking-wider">
                  {build.format}
                </span>
              </MenuItem>
            );
          })}
          <MenuSeparator className="bg-ink/15 mx-3.5 my-1.5 h-0.5" />
          <MenuItem render={<Link to="/download" />} className={MENU_ITEM}>
            <DownloadIcon aria-hidden className="size-4.5" />
            All downloads
          </MenuItem>
        </MenuContent>
      </Menu>
    </div>
  );
};

const TEXT_LINK_TONE: Record<SplitTone, string> = {
  paper: "fine-hover:bg-brand",
  brand: "fine-hover:bg-paper",
};

/** The way in without installing anything. */
export const BrowserLink = ({ tone = "paper" }: { tone?: SplitTone }) => (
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
);

/** The desktop download, with the browser inbox next to it. */
export const GetStartedActions = ({
  tone = "paper",
  className,
}: {
  tone?: SplitTone;
  className?: string;
}) => (
  <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-3", className)}>
    <DownloadButton tone={tone} />
    <BrowserLink tone={tone} />
  </div>
);
