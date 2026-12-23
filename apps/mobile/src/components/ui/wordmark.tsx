import { MARK_PATH } from "@rebots/client/mark-path";
import {
  WORDMARK_LETTERS,
  WORDMARK_MARK,
  WORDMARK_VIEW_BOX,
} from "@rebots/client/wordmark-path";
import Svg, { Path } from "react-native-svg";
import { useCSSVariable } from "uniwind";

const RATIO = 3298 / 749;

/** The Re:bots logo, in the text color. */
export const Wordmark = ({ height }: { height: number }) => {
  const color = String(useCSSVariable("--color-foreground"));
  return (
    <Svg
      viewBox={WORDMARK_VIEW_BOX}
      height={height}
      width={height * RATIO}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Re:bots"
    >
      <Path d={WORDMARK_LETTERS} fill={color} />
      <Path d={MARK_PATH} transform={WORDMARK_MARK} fill={color} />
    </Svg>
  );
};
