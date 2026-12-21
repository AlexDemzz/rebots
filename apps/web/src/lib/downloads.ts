export type DesktopOs = "macos" | "windows" | "linux";

export interface DesktopBuild {
  os: DesktopOs;
  /** What sets this build apart from the other builds for the same system. */
  variant?: string;
  /** The file's name in the release. apps/desktop's electron-builder config writes these names. */
  file: string;
  format: string;
}

export const DESKTOP_BUILDS = {
  "macos-arm64": {
    os: "macos",
    variant: "Apple silicon",
    file: "Rebots-mac-arm64.dmg",
    format: "DMG",
  },
  "macos-x64": {
    os: "macos",
    variant: "Intel",
    file: "Rebots-mac-x64.dmg",
    format: "DMG",
  },
  windows: {
    os: "windows",
    file: "Rebots-windows-x64.exe",
    format: "EXE",
  },
  linux: {
    os: "linux",
    file: "Rebots-linux-x64.AppImage",
    format: "AppImage",
  },
} as const satisfies Record<string, DesktopBuild>;

export type DesktopPlatform = keyof typeof DESKTOP_BUILDS;

export const OS_NAMES: Record<DesktopOs, string> = {
  macos: "macOS",
  windows: "Windows",
  linux: "Linux",
};

export const isDesktopPlatform = (value: string): value is DesktopPlatform =>
  Object.hasOwn(DESKTOP_BUILDS, value);

export const DESKTOP_PLATFORMS =
  Object.keys(DESKTOP_BUILDS).filter(isDesktopPlatform);

/**
 * The build a browser runs, as far as its user agent tells. A phone, a tablet or anything
 * unrecognised gets null: there is no build to offer it, so the visitor picks one.
 * An iPad asks for desktop sites as a Mac, and only its touch screen gives it away.
 * A user agent can't tell Apple silicon from Intel: see useDetectedPlatform.
 */
export const platformFromNavigator = ({
  userAgent,
  maxTouchPoints,
}: Pick<Navigator, "userAgent" | "maxTouchPoints">): DesktopPlatform | null => {
  if (/Android|iPhone|iPad|CrOS/u.test(userAgent)) {
    return null;
  }
  if (/Windows/u.test(userAgent)) {
    return "windows";
  }
  if (/Macintosh|Mac OS X/u.test(userAgent)) {
    return maxTouchPoints > 1 ? null : "macos-arm64";
  }
  if (/Linux|X11/u.test(userAgent)) {
    return "linux";
  }
  return null;
};
