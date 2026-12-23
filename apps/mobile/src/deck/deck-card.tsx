import { compactAge, dueLabel, dueUrgency } from "@rebots/client/format";
import type { InboxItemDetail, InboxListItem } from "@rebots/client/types";
import { Text, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";

import { SourceTile } from "@/components/ui/source-tile";

const DUE_CLASS = {
  overdue: "text-danger",
  soon: "text-warning",
  later: "text-muted",
} as const;

/** What a card says: who asks, the question, and what the bot wrote about it. */
export const DeckCard = ({
  item,
  detail,
  now,
}: {
  item: InboxListItem;
  /** Missing while it loads: the list already has the question. */
  detail: InboxItemDetail | undefined;
  now: number;
}) => (
  <>
    <View className="flex-row items-center gap-3 px-5 pt-5 pb-3">
      <SourceTile source={{ name: item.sourceName, logo: item.sourceLogo }} />
      <View className="flex-1">
        <Text
          numberOfLines={1}
          className="text-foreground text-base font-medium"
        >
          {item.bot}
        </Text>
        <Text numberOfLines={1} className="text-muted text-sm">
          {item.sourceName}
        </Text>
      </View>
      <View className="items-end">
        <Text className="text-muted text-sm tabular-nums">
          {compactAge(item.createdAt, now)}
        </Text>
        {item.expiresAt ? (
          <Text
            className={`text-sm tabular-nums ${DUE_CLASS[dueUrgency(item.expiresAt, now)]}`}
          >
            {dueLabel(item.expiresAt, now)}
          </Text>
        ) : null}
      </View>
    </View>
    <ScrollView
      className="flex-1"
      contentContainerClassName="gap-4 px-5 pt-1 pb-6"
      showsVerticalScrollIndicator={false}
    >
      <Text
        accessibilityRole="header"
        className="text-foreground text-2xl leading-8 font-medium"
      >
        {item.title}
      </Text>
      {detail?.body ? (
        <Text className="text-foreground/90 text-base leading-6">
          {detail.body}
        </Text>
      ) : null}
    </ScrollView>
  </>
);
