import { cn } from "heroui-native/utils";
import { useState } from "react";
import { Text, TextInput, View, useWindowDimensions } from "react-native";

const LINE = 20;
const PADDING = 8;
/** Both the field and the text that gives it its height: they must break lines at the same places. */
const TYPE = "font-normal text-foreground py-2 text-base leading-5";

/**
 * A field as high as its text, up to a number of lines, and then it scrolls. It keeps its own text: a
 * value sent back on every letter would cost iOS its autocorrection.
 *
 * React Native 0.88 measures a field that starts empty by its placeholder, whatever is written in it
 * later. So an invisible copy of the text gives the height, and the field lies over it.
 */
export const GrowingField = ({
  label,
  placeholder,
  defaultText,
  maxLines = 6,
  autoFocus = false,
  className,
  onChangeText,
}: {
  /** For screen readers. */
  label: string;
  placeholder: string;
  defaultText: string;
  maxLines?: number;
  autoFocus?: boolean;
  className?: string;
  onChangeText: (text: string) => void;
}) => {
  const { fontScale } = useWindowDimensions();
  const [copy, setCopy] = useState(defaultText);
  return (
    <View
      className={cn("shrink overflow-hidden", className)}
      style={{ maxHeight: maxLines * LINE * fontScale + PADDING * 2 }}
    >
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className={cn(TYPE, "opacity-0")}
      >
        {/* The last line counts even when nothing is on it yet. */}
        {`${copy || placeholder}\u200B`}
      </Text>
      <TextInput
        autoFocus={autoFocus}
        accessibilityLabel={label}
        className={cn(TYPE, "absolute inset-0")}
        placeholderTextColorClassName="accent-muted"
        cursorColorClassName="accent-foreground"
        selectionColorClassName="accent-foreground"
        multiline
        // On its side, Android would cover the screen with a field of its own, without "Send".
        disableFullscreenUI
        textAlignVertical="top"
        defaultValue={defaultText}
        placeholder={placeholder}
        onChangeText={(text) => {
          setCopy(text);
          onChangeText(text);
        }}
      />
    </View>
  );
};
