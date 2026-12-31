import { SITE_REPO_URL } from "@rebots/api/repo-stars";
import { Button } from "@rebots/ui/components/button";
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@rebots/ui/components/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@rebots/ui/components/dropdown-menu";
import { cn } from "@rebots/ui/lib/utils";
import {
  IconArrowRight,
  IconChevronDown,
  IconDownload,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { count } from "@/analytics/posthog";
import {
  DESKTOP_BUILDS,
  DESKTOP_PLATFORMS,
  OS_NAMES,
  downloadPath,
} from "@/lib/downloads";
import type { DesktopPlatform } from "@/lib/downloads";
import { useDetectedPlatform } from "@/lib/use-detected-platform";

import { GithubLogo } from "./github-logo";
import { PlatformLogo } from "./platform-logos";

type Look = Pick<ComponentProps<typeof Button>, "variant" | "size">;

/** `brand` on paper, `ink` on yellow. */
type MainVariant = "brand" | "ink";

const DownloadLink = ({
  platform,
  children,
  onClick,
  ...props
}: Omit<ComponentProps<"a">, "href"> & {
  platform: DesktopPlatform;
}) => (
  <a
    href={downloadPath(platform)}
    {...props}
    onClick={(event) => {
      onClick?.(event);
      count("download_started", { system: DESKTOP_BUILDS[platform].os });
    }}
  >
    {children}
  </a>
);

/** A button to the page with every build. It names no system, so it holds for any visitor. */
export const DownloadPageLink = ({ variant = "brand", size = "2xl" }: Look) => (
  <Button variant={variant} size={size} render={<Link to="/download" />}>
    <IconDownload data-icon="inline-start" aria-hidden />
    Download
  </Button>
);

/** One button that downloads a given build. */
export const BuildLink = ({
  platform,
  variant = "brand",
  size = "2xl",
  children,
}: Look & {
  platform: DesktopPlatform;
  children: ReactNode;
}) => (
  <Button
    variant={variant}
    size={size}
    render={<DownloadLink platform={platform} />}
  >
    <IconDownload data-icon="inline-start" aria-hidden />
    {children}
  </Button>
);

/**
 * One button that downloads the build for the visitor's system. For what only shows after
 * hydration: it isn't told what the server knows, so in the server's page it would change.
 */
export const PrimaryAction = ({ size }: Pick<Look, "size">) => {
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

// The colour behind the logo, for the parts of it that are holes.
const LOGO_KNOCKOUT: Record<MainVariant, string> = {
  brand: "[--logo-knockout:var(--brand)]",
  ink: "[--logo-knockout:var(--ink)]",
};

/**
 * The download for the visitor's system, with every other build one click away. On a phone
 * or an unknown system it is `fallback`, by default a button to the page with every build.
 */
export const DownloadButton = ({
  platform: requested,
  variant = "brand",
  fallback,
}: {
  /** What requestPlatform read for this page. */
  platform: DesktopPlatform | null;
  variant?: MainVariant;
  fallback?: ReactNode;
}) => {
  const detected = useDetectedPlatform(requested);
  // The menu hangs from the whole group, not from the chevron that opens it.
  const [group, setGroup] = useState<HTMLDivElement | null>(null);

  const otherwise =
    fallback === undefined ? <DownloadPageLink variant={variant} /> : fallback;
  if (!detected) {
    return otherwise;
  }
  const { os } = DESKTOP_BUILDS[detected];
  // An iPad's request reads like a Mac's. Its touch screen gives it away in CSS, so it gets
  // the fallback from the first paint.
  const maybeIpad = os === "macos";

  const pill = (
    <DropdownMenu>
      <ButtonGroup
        ref={setGroup}
        variant={variant}
        className={maybeIpad ? "pointer-coarse:hidden" : undefined}
      >
        <Button
          variant="brand-segment"
          size="2xl"
          render={<DownloadLink platform={detected} />}
        >
          <PlatformLogo os={os} className={LOGO_KNOCKOUT[variant]} />
          Download for {OS_NAMES[os]}
        </Button>
        <ButtonGroupSeparator />
        <DropdownMenuTrigger
          render={
            <Button
              variant="brand-segment"
              size="icon-2xl"
              aria-label="Other downloads"
            />
          }
        >
          <IconChevronDown
            aria-hidden
            className="in-aria-expanded:rotate-180 motion-safe:transition-transform"
          />
        </DropdownMenuTrigger>
      </ButtonGroup>
      <DropdownMenuContent
        variant="brand"
        anchor={group}
        sideOffset={10}
        collisionPadding={16}
        className="w-auto min-w-[max(var(--anchor-width),18rem)]"
      >
        <DropdownMenuGroup>
          {DESKTOP_PLATFORMS.map((platform) => {
            const build = DESKTOP_BUILDS[platform];
            return (
              <DropdownMenuItem
                key={platform}
                variant="brand"
                className="[--logo-knockout:var(--card)] focus:[--logo-knockout:var(--brand)]"
                render={<DownloadLink platform={platform} />}
              >
                <PlatformLogo os={build.os} />
                <span className="whitespace-nowrap">
                  {OS_NAMES[build.os]}
                  {"variant" in build ? ` · ${build.variant}` : null}
                </span>
                <span className="text-ink/60 ms-auto ps-6 text-xs tracking-wider">
                  {build.format}
                </span>
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem variant="brand" render={<Link to="/download" />}>
            <IconDownload aria-hidden />
            All downloads
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return maybeIpad ? (
    <>
      {pill}
      <div className="hidden pointer-coarse:contents">{otherwise}</div>
    </>
  ) : (
    pill
  );
};

/** The way in without installing anything. */
export const BrowserLink = () => (
  <Button
    variant="brand-link"
    size="xl"
    render={<Link to="/inbox" search={{ view: "needs" }} />}
  >
    Open in your browser
    <IconArrowRight data-icon="inline-end" aria-hidden />
  </Button>
);

/** The price and the licence in one quiet line, which leads to the code. */
const OpenSourceLink = () => (
  <Button
    variant="brand-caption"
    size="xl"
    render={
      <a
        href={SITE_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Free and open source, on GitHub"
      />
    }
  >
    <GithubLogo />
    Free and open source
  </Button>
);

/** The desktop download, with the link to the code under it. */
export const GetStartedActions = ({
  platform,
  variant,
  className,
}: {
  /** What requestPlatform read for this page. */
  platform: DesktopPlatform | null;
  variant?: MainVariant;
  className?: string;
}) => (
  <div className={cn("flex flex-col items-start gap-2", className)}>
    <DownloadButton platform={platform} variant={variant} />
    <OpenSourceLink />
  </div>
);
