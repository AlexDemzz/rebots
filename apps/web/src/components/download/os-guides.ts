import type { DesktopOs } from "@/lib/downloads";

export interface OsGuide {
  /** One line for the card on the download page. */
  summary: string;
  description: string;
  requirements: readonly { label: string; value: string }[];
  steps: readonly { title: string; body: string }[];
}

const SIGN_IN = {
  title: "Sign in",
  body: "Continue with Google or Apple, or type your email and the code you receive. A first sign-in creates your inbox.",
} as const;

// System versions are the ones Electron supports: see apps/desktop.
export const OS_GUIDES: Record<DesktopOs, OsGuide> = {
  macos: {
    summary: "macOS 13 Ventura or later",
    description:
      "Download Re:bots for macOS, on Apple silicon or Intel. The inbox for your AI agents’ questions, in your menu bar.",
    requirements: [
      { label: "System", value: "macOS 13 Ventura or later" },
      {
        label: "Apple silicon",
        value:
          "Apple menu › About This Mac shows a chip named Apple M1 or later",
      },
      {
        label: "Intel",
        value: "Apple menu › About This Mac shows an Intel processor",
      },
    ],
    steps: [
      {
        title: "Move it to Applications",
        body: "Open the .dmg file and drag Rebots into the Applications folder.",
      },
      {
        title: "Open it",
        body: "Open Rebots from your Applications folder. It stays in the menu bar when you close its window.",
      },
      SIGN_IN,
    ],
  },
  windows: {
    summary: "Windows 10 or later, 64-bit",
    description:
      "Download Re:bots for Windows 10 and 11. The inbox for your AI agents’ questions, in your system tray.",
    requirements: [
      { label: "System", value: "Windows 10 or later" },
      { label: "Processor", value: "64-bit (x64)" },
    ],
    steps: [
      {
        title: "Run the installer",
        body: "Open the .exe file. If SmartScreen appears, click More info, then Run anyway.",
      },
      {
        title: "Find it in the tray",
        body: "Re:bots opens once installed, and stays in the system tray when you close its window.",
      },
      SIGN_IN,
    ],
  },
  linux: {
    summary: "Ubuntu, Fedora, Debian and others, 64-bit",
    description:
      "Download Re:bots for Linux as an AppImage. The inbox for your AI agents’ questions, in your system tray.",
    requirements: [
      {
        label: "System",
        value:
          "A supported release of Ubuntu, Fedora, Debian or a similar distribution",
      },
      { label: "Processor", value: "64-bit (x64)" },
    ],
    steps: [
      {
        title: "Make it executable",
        body: "In your file manager, allow the .AppImage file to run as a program, or use chmod +x in a terminal.",
      },
      {
        title: "Open it",
        body: "Double-click the file. There is nothing to install: it runs from wherever you keep it.",
      },
      SIGN_IN,
    ],
  },
};
