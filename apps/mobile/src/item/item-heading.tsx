import { shortTime } from "@rebots/client/format";
import type { SourceIdentity } from "@rebots/db/inbox-types";
import { Text, View, useWindowDimensions } from "react-native";

import { SourceTile } from "@/components/ui/source-tile";

/** The bar is as high as the system says, whatever the text size. */
const MAX_FONT_SCALE = 1.2;
const BACK_BUTTON = 76;
const TOOL = 46;

/** Who asks and since when, as the title of the item's bar. */
export const ItemHeading = ({
  source,
  bot,
  createdAt,
  tools,
}: {
  source: SourceIdentity;
  bot: string;
  createdAt: Date;
  /** How many buttons stand on the other side of the system's bar. Left out in a bar that shares its room. */
  tools?: number;
}) => {
  const { width } = useWindowDimensions();
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${bot} via ${source.name}, ${shortTime(createdAt)}`}
      className="shrink flex-row items-center gap-2.5"
      // The system centers a title without cutting it: a long name would lie under the buttons.
      style={
        tools === undefined
          ? undefined
          : { maxWidth: width - BACK_BUTTON - 40 - tools * TOOL }
      }
    >
      <SourceTile source={source} size="sm" />
      <View className="shrink">
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          className="text-foreground text-base leading-5 font-medium"
        >
          {bot}
        </Text>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          className="text-muted text-xs font-normal tabular-nums"
        >
          {shortTime(createdAt)}
        </Text>
      </View>
    </View>
  );
};
