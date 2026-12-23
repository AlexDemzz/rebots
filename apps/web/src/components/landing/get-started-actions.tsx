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
import { Link } from "@tanstack/react-router";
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

import { GithubLogo } from "./github-logo";
import { PlatformLogo } from "./platform-logos";

type Look = Pick<ComponentProps<typeof Button>, "variant" | "size">;

/** `brand` on paper, `ink` on yellow. */
type MainVariant = "brand" | "ink";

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

/** A button to the page with every build. It names no system, so it holds for any visitor. */
export const DownloadPageLink = ({ variant = "brand", size = "2xl" }: Look) => (
  <Button variant={variant} size={size} render={<Link to="/download" />}>
    <DownloadIcon data-icon="inline-start" aria-hidden />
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
    <DownloadIcon data-icon="inline-start" aria-hidden />
    {children}
  </Button>
);

/** One button that downloads the build for the visitor's system, once it is known. */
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
 * The download for the visitor's system, with every other build one click away. While the
 * system isn't known (on the server, on a phone, on an unknown system) it is `fallback`,
 * by default a button to the page with every build.
 */
export const DownloadButton = ({
  variant = "brand",
  fallback,
}: {
  variant?: MainVariant;
  fallback?: ReactNode;
}) => {
  const detected = useDetectedPlatform();
  // The menu hangs from the whole group, not from the chevron that opens it.
  const [group, setGroup] = useState<HTMLDivElement | null>(null);

  if (!detected) {
    return fallback === undefined ? (
      <DownloadPageLink variant={variant} />
    ) : (
      fallback
    );
  }
  const { os } = DESKTOP_BUILDS[detected];

  return (
    <DropdownMenu>
      <ButtonGroup ref={setGroup} variant={variant}>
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
          <ChevronDownIcon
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
            <DownloadIcon aria-hidden />
            All downloads
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/** The way in without installing anything. */
export const BrowserLink = () => (
  <Button
    variant="brand-link"
    size="xl"
    className="-ms-3"
    render={<Link to="/inbox" search={{ view: "needs" }} />}
  >
    Open in your browser
    <ArrowRightIcon data-icon="inline-end" aria-hidden />
  </Button>
);

/** The price and the licence in one quiet line, which leads to the code. */
const OpenSourceLink = () => (
  <Button
    variant="brand-caption"
    size="xl"
    className="-ms-3"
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
  variant,
  className,
}: {
  variant?: MainVariant;
  className?: string;
}) => (
  <div className={cn("flex flex-col items-start gap-2", className)}>
    <DownloadButton variant={variant} />
    <OpenSourceLink />
  </div>
);
