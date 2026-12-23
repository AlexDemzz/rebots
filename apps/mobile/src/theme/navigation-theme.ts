import { DarkTheme, DefaultTheme } from "expo-router";
import type { Theme } from "expo-router";
import { useMemo } from "react";
import { useCSSVariable, useUniwind } from "uniwind";

const FACES = {
  regular: { fontFamily: "Geist-Regular", fontWeight: "400" },
  medium: { fontFamily: "Geist-Medium", fontWeight: "500" },
  bold: { fontFamily: "Geist-SemiBold", fontWeight: "600" },
  heavy: { fontFamily: "Geist-Bold", fontWeight: "700" },
} as const satisfies Theme["fonts"];

/** The colors of global.css, for what React Native Screens draws: headers, tab bars, sheets. */
export const useNavigationTheme = (): Theme => {
  const { theme } = useUniwind();
  const [surface, foreground, hairline, accent, waiting] = useCSSVariable([
    "--color-surface",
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
        background: surface,
        card: surface,
        text: foreground,
        border: hairline,
        notification: waiting,
      },
      fonts: FACES,
    };
  }, [theme, surface, foreground, hairline, accent, waiting]);
};
