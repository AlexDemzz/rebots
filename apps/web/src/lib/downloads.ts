export const DESKTOP_OSES = ["macos", "windows", "linux"] as const;

export type DesktopOs = (typeof DESKTOP_OSES)[number];

export interface DesktopBuild {
  os: DesktopOs;
  arch: "arm64" | "x64";
  /** What sets this build apart from the other builds for the same system. */
  variant?: string;
  /** The published file's name. apps/desktop's electron-builder config writes these names. */
  file: string;
  format: string;
}

/** The first build listed for a system is the one it gets when nothing says which to pick. */
export const DESKTOP_BUILDS = {
  "macos-arm64": {
    os: "macos",
    arch: "arm64",
    variant: "Apple silicon",
    file: "Rebots-mac-arm64.dmg",
    format: "DMG",
  },
  "macos-x64": {
    os: "macos",
    arch: "x64",
    variant: "Intel",
    file: "Rebots-mac-x64.dmg",
    format: "DMG",
  },
  windows: {
    os: "windows",
    arch: "x64",
    file: "Rebots-windows-x64.exe",
    format: "EXE",
  },
  linux: {
    os: "linux",
    arch: "x64",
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

/** Systems whose app is announced: they have a name to show and nothing to download. */
export const MOBILE_OSES = ["ios", "android"] as const;

export type MobileOs = (typeof MOBILE_OSES)[number];

export const MOBILE_OS_NAMES: Record<MobileOs, string> = {
  ios: "iOS",
  android: "Android",
};

export interface MobileBeta {
  /** Where a tester gets the app: TestFlight's public link, or Google Play's opt-in page. */
  url: string;
  /** The Google Group whose members may open Google Play's opt-in page. */
  group?: string;
}

/** The open beta of each phone app. Null until its link works: it then reads "Coming soon". */
export const MOBILE_BETAS: Record<MobileOs, MobileBeta | null> = {
  ios: { url: "https://testflight.apple.com/join/vG7N6jcc" },
  android: {
    group: "https://groups.google.com/g/rebots-android-beta",
    url: "https://play.google.com/apps/testing/app.rebots.mobile",
  },
};

export const isDesktopOs = (value: string): value is DesktopOs =>
  Object.hasOwn(OS_NAMES, value);

const isDesktopPlatform = (value: string): value is DesktopPlatform =>
  Object.hasOwn(DESKTOP_BUILDS, value);

export const DESKTOP_PLATFORMS =
  Object.keys(DESKTOP_BUILDS).filter(isDesktopPlatform);

export const platformsFor = (os: DesktopOs) =>
  DESKTOP_PLATFORMS.filter((platform) => DESKTOP_BUILDS[platform].os === os);

/** The build a download link asks for: a system's first one, or the one for `arch`. */
export const findPlatform = (os: string, arch: string | null) =>
  DESKTOP_PLATFORMS.find((platform) => {
    const build = DESKTOP_BUILDS[platform];
    return build.os === os && (arch === null || build.arch === arch);
  });

/** Where a build is downloaded from, whichever version is the latest. */
export const downloadPath = (platform: DesktopPlatform) => {
  const { os, arch } = DESKTOP_BUILDS[platform];
  const latest = `/download/${os}/latest`;
  return findPlatform(os, null) === platform
    ? latest
    : `${latest}?arch=${arch}`;
};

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
