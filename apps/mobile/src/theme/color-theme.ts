import { Uniwind } from "uniwind";

import { savedChoice } from "@/lib/saved-choice";

export const COLOR_THEMES = ["system", "light", "dark"] as const;
export type ColorTheme = (typeof COLOR_THEMES)[number];

export const COLOR_THEME_NAME: Record<ColorTheme, string> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

const { get, set, useChoice } = savedChoice("rebots-theme", COLOR_THEMES);

export const useColorTheme = () => useChoice() ?? "system";

/** The system's own parts follow too: tab bar, menus, alerts, keyboard. */
export const setColorTheme = (theme: ColorTheme) => {
  set(theme);
  Uniwind.setTheme(theme);
};

/** Called before the first render, so that no page shows in the other colors. */
export const restoreColorTheme = () => {
  const theme = get();
  if (theme && theme !== "system") {
    Uniwind.setTheme(theme);
  }
};
