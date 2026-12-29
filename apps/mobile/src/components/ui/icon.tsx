import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { SymbolView } from "expo-symbols";
import { useWindowDimensions } from "react-native";
import { useCSSVariable } from "uniwind";

/** One icon of the app: an SF Symbol on iOS and the Material Symbol that means the same on Android. */
const SYMBOLS = {
  back: { ios: "chevron.backward", android: "arrow_back" },
  check: { ios: "checkmark", android: "check" },
  chevron: { ios: "chevron.right", android: "chevron_right" },
  copy: { ios: "doc.on.doc", android: "content_copy" },
  done: { ios: "checkmark.circle", android: "check_circle" },
  dismiss: { ios: "xmark", android: "close" },
  inbox: { ios: "tray", android: "inbox" },
  list: { ios: "chevron.up", android: "keyboard_arrow_up" },
  menu: { ios: "line.3.horizontal", android: "menu" },
  open: { ios: "arrow.up.right", android: "arrow_outward" },
  share: { ios: "square.and.arrow.up", android: "share" },
  snooze: { ios: "moon.zzz", android: "snooze" },
  waiting: { ios: "hourglass", android: "hourglass_empty" },
  write: { ios: "pencil", android: "edit" },
  warning: { ios: "exclamationmark.triangle", android: "warning" },
} as const satisfies Record<string, { ios: SFSymbol; android: AndroidSymbol }>;

const isAndroid = process.env.EXPO_OS === "android";

type IconColor =
  | "foreground"
  | "muted"
  | "danger"
  | "warning"
  | "brand-foreground";

export const Icon = ({
  name,
  size = 18,
  color = "foreground",
}: {
  name: keyof typeof SYMBOLS;
  size?: number;
  color?: IconColor;
}) => {
  const tint = useCSSVariable(`--color-${color}`);
  const { fontScale } = useWindowDimensions();
  return (
    <SymbolView
      name={SYMBOLS[name]}
      // Android draws it as a letter, which grows with the system's text out of a box that doesn't.
      size={isAndroid ? size / fontScale : size}
      style={isAndroid ? { width: size, height: size } : undefined}
      tintColor={String(tint)}
    />
  );
};
