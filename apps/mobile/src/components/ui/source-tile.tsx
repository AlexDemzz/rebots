import { initials } from "@rebots/client/format";
import type { SourceIdentity, SourceLogo } from "@rebots/db/inbox-types";
import { cn } from "heroui-native/utils";
import type { ImageSourcePropType } from "react-native";
import { Image, Text, View } from "react-native";

import claude from "@/assets/images/logos/claude.png";
import grok from "@/assets/images/logos/grok.png";
import hermesAgent from "@/assets/images/logos/hermes-agent.png";
import mausbotFigure from "@/assets/images/logos/mausbot-figure.png";
import muse from "@/assets/images/logos/muse.png";
import openai from "@/assets/images/logos/openai.png";
import openbotFigure from "@/assets/images/logos/openbot-figure.png";
import openclaw from "@/assets/images/logos/openclaw.png";
import orca from "@/assets/images/logos/orca.png";

/** `figure`: a logo that is itself a filled square, whose drawing alone covers the tile. */
const LOGOS: Record<
  SourceLogo,
  { image: ImageSourcePropType; figure?: boolean }
> = {
  grok: { image: grok },
  claude: { image: claude },
  muse: { image: muse },
  openai: { image: openai },
  orca: { image: orca },
  mausbot: { image: mausbotFigure, figure: true },
  openclaw: { image: openclaw },
  "hermes-agent": { image: hermesAgent },
  openbot: { image: openbotFigure, figure: true },
};

const SIZE = {
  sm: { tile: "size-7 rounded-xl", initials: "text-xs" },
  md: { tile: "size-9 rounded-xl", initials: "text-sm" },
  lg: { tile: "size-14 rounded-2xl", initials: "text-xl" },
} as const;

/**
 * A source at a glance: its platform's logo in the text color, or two letters of its name. It
 * always goes with the name, which screen readers read instead.
 */
export const SourceTile = ({
  source,
  size = "md",
  unread,
}: {
  source: SourceIdentity;
  size?: keyof typeof SIZE;
  /** The marker of what is new, on the tile's corner and never in a column of its own. Orange for an ask, gray for an update, which nothing waits on. */
  unread?: "ask" | "update";
}) => {
  const logo = source.logo ? LOGOS[source.logo] : undefined;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View
        className={cn(
          "bg-key items-center justify-center overflow-hidden",
          SIZE[size].tile
        )}
      >
        {logo ? (
          <Image
            source={logo.image}
            resizeMode="contain"
            className={logo.figure ? "size-full" : "size-[64%]"}
            tintColorClassName="accent-foreground"
          />
        ) : (
          <Text
            allowFontScaling={false}
            className={cn("text-foreground font-semibold", SIZE[size].initials)}
          >
            {initials(source.name)}
          </Text>
        )}
      </View>
      {unread ? (
        <View
          className={cn(
            "absolute -end-1 -top-1 size-3",
            unread === "ask"
              ? "waiting-marker"
              : "border-surface bg-muted rounded-full border-2"
          )}
        />
      ) : null}
    </View>
  );
};
