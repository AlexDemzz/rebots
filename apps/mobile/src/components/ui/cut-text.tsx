import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { ELLIPSIS, LINES, MORE, cutToLines } from "./cut-to-lines";

/** A long text cut as the App Store cuts a description. Pressing it shows the rest. */
export const CutText = ({
  children,
  className,
  accessibilityLabel,
}: {
  children: string;
  className: string;
  accessibilityLabel: string;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [lines, setLines] = useState<string[]>();
  const cut = lines && cutToLines(lines);
  if (isOpen || cut === null) {
    return (
      <Text selectable className={className}>
        {children}
      </Text>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => setIsOpen(true)}
    >
      {/* Never seen: only the whole text says where its lines break. */}
      <View
        aria-hidden
        pointerEvents="none"
        className="absolute inset-x-0 top-0 h-0 overflow-hidden"
      >
        <Text
          className={className}
          onTextLayout={({ nativeEvent }) =>
            setLines(nativeEvent.lines.map(({ text }) => text))
          }
        >
          {children}
        </Text>
      </View>
      <Text numberOfLines={LINES} className={className}>
        {cut ?? children}
        {cut ? ELLIPSIS : null}
        {cut ? <Text className="font-sans font-semibold">{MORE}</Text> : null}
      </Text>
    </Pressable>
  );
};
