import { readMarkdown } from "@rebots/client/markdown";
import type { Span } from "@rebots/client/markdown";
import { cn } from "heroui-native/utils";
import { Text, View } from "react-native";

import { useLinkPress } from "@/lib/use-link-press";

/** A list in a list starts further in. Deeper than this, a phone has no room left. */
const INDENT = ["", "", "ps-5", "ps-10"];

const Run = ({ span }: { span: Span }) => (
  <Text
    {...useLinkPress(span.href)}
    className={cn(
      span.isBold && "font-semibold",
      span.isItalic && "italic",
      span.isCode && "bg-default font-machine text-sm",
      span.href && "text-foreground underline"
    )}
  >
    {span.text}
  </Text>
);

export const MarkdownText = ({ text }: { text: string }) => (
  <View className="gap-2">
    {readMarkdown(text).map(({ spans, depth, marker }, position) => (
      // Lines have no identity of their own and never reorder.
      <View
        key={position}
        className={cn("flex-row", INDENT[Math.min(depth, INDENT.length - 1)])}
      >
        {depth > 0 ? (
          <Text className="text-muted min-w-5 pe-1.5 text-base leading-6 font-normal tabular-nums">
            {marker}
          </Text>
        ) : null}
        <Text className="text-foreground/90 flex-1 text-base leading-6 font-normal">
          {spans.map((span, index) => (
            <Run key={index} span={span} />
          ))}
        </Text>
      </View>
    ))}
  </View>
);
