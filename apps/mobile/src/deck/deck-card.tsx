import {
  compactAge,
  countdown,
  dueLabel,
  dueUrgency,
} from "@rebots/client/format";
import type { InboxItemDetail, InboxListItem } from "@rebots/client/types";
import { Text, View } from "react-native";
import { ScrollView } from "react-native-gesture-handler";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { SourceTile } from "@/components/ui/source-tile";
import { ItemContent } from "@/item/item-content";

const DUE_CLASS = {
  overdue: "text-danger",
  soon: "text-warning",
  later: "text-muted",
} as const;

const deadlineWords = (expiresAt: Date, now: number) => {
  const left = expiresAt.getTime() - now;
  return left > 0 ? `in ${countdown(left)}` : "now";
};

/** What a card says: who asks, the question, and what the bot wrote about it. */
export const DeckCard = ({
  item,
  detail,
  now,
  onOpen,
  onReply,
  onSnooze,
}: {
  item: InboxListItem;
  /** Missing while it loads: the list already has the question. */
  detail: InboxItemDetail | undefined;
  now: number;
  /** Opens the ask in full: a card has no room for a wide table. */
  onOpen: (id: string) => void;
  onReply: (id: string) => void;
  onSnooze: (id: string) => void;
}) => {
  const settled = item.actions.find(({ id }) => id === item.defaultAction);
  return (
    <>
      <View className="flex-row items-center gap-3 ps-5 pe-2.5 pt-3.5 pb-2">
        <SourceTile source={{ name: item.sourceName, logo: item.sourceLogo }} />
        <View className="flex-1">
          <View className="flex-row items-baseline gap-2">
            <Text
              numberOfLines={1}
              className="text-foreground shrink text-base font-medium"
            >
              {item.bot}
            </Text>
            <Text className="text-muted text-sm font-normal tabular-nums">
              {compactAge(item.createdAt, now)}
            </Text>
          </View>
          {item.expiresAt ? (
            <Text
              className={`text-sm font-normal tabular-nums ${DUE_CLASS[dueUrgency(item.expiresAt, now)]}`}
            >
              {dueLabel(item.expiresAt, now)}
            </Text>
          ) : (
            <Text numberOfLines={1} className="text-muted text-sm font-normal">
              {item.series ? `Update via ${item.sourceName}` : item.sourceName}
            </Text>
          )}
        </View>
        {/* What can be done besides answering, as icons: the words are for the answers. */}
        <View className="flex-row">
          {item.allowText ? (
            <Button
              isIconOnly
              variant="ghost-muted"
              accessibilityLabel="Reply in your own words"
              onPress={() => onReply(item.id)}
            >
              <Icon name="write" size={18} color="muted" />
            </Button>
          ) : null}
          {item.series ? null : (
            <Button
              isIconOnly
              variant="ghost-muted"
              accessibilityLabel="Snooze"
              onPress={() => onSnooze(item.id)}
            >
              <Icon name="snooze" size={19} color="muted" />
            </Button>
          )}
        </View>
      </View>
      {settled && item.expiresAt ? (
        <Text className="text-muted px-5 pb-2 text-sm font-normal">
          Without an answer, “{settled.label}” applies{" "}
          {deadlineWords(item.expiresAt, now)}.
        </Text>
      ) : null}
      <View className="flex-1">
        <ScrollView
          className="flex-1"
          contentContainerClassName="gap-4 px-5 pt-1 pb-5"
          showsVerticalScrollIndicator={false}
        >
          <ItemContent
            item={{
              title: item.title,
              status: "open",
              snoozedUntil: null,
              openUrl: item.openUrl,
              body: detail?.body,
              blocks: detail?.blocks,
            }}
            onOpen={() => onOpen(item.id)}
          />
        </ScrollView>
        {/* Says that the text goes on. */}
        <View
          pointerEvents="none"
          className="from-surface to-surface/0 absolute inset-x-0 bottom-0 h-5 bg-linear-to-t"
        />
      </View>
    </>
  );
};
