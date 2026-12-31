import { DarkTheme, DefaultTheme } from "expo-router";
import type { Theme } from "expo-router";
import { useMemo } from "react";
import { useCSSVariable, useUniwind } from "uniwind";

/** The colors of global.css, for what React Native Screens draws: headers, tab bars, sheets. */
export const useNavigationTheme = (): Theme => {
  const { theme } = useUniwind();
  const [page, foreground, hairline, accent, waiting] = useCSSVariable([
    "--color-page",
    "--color-foreground",
    "--color-hairline",
    "--color-accent",
    "--color-waiting",
  ]).map(String) as [string, string, string, string, string];

  return useMemo(() => {
    const base = theme === "dark" ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        primary: accent,
        background: page,
        card: page,
        text: foreground,
        border: hairline,
        notification: waiting,
      },
    };
  }, [theme, page, foreground, hairline, accent, waiting]);
};
