import { wakeLabel } from "@rebots/client/format";
import type { ItemDetailData } from "@rebots/client/types";
import type { Ref } from "react";
import { Text, View } from "react-native";
import type { HostInstance } from "react-native";

import { ItemBlocks } from "./blocks/item-blocks";

/** What a bot asks: the question, its context and the evidence. It brings no margin of its own. */
export const ItemContent = ({
  item,
  titleRef,
  onOpen,
}: {
  item: Pick<ItemDetailData, "title" | "status" | "snoozedUntil"> &
    // Missing while only the list knows the item.
    Partial<Pick<ItemDetailData, "body" | "blocks">>;
  titleRef?: Ref<HostInstance>;
  /** Given inside a card, whose own sideways drag answers: what needs one opens the item instead. */
  onOpen?: () => void;
}) => (
  <View className="gap-5">
    <View className="gap-2">
      <Text
        ref={titleRef}
        accessibilityRole="header"
        className="text-foreground text-2xl leading-8 font-medium"
      >
        {item.title}
      </Text>
      {item.status === "snoozed" && item.snoozedUntil ? (
        <Text className="text-muted text-sm font-normal">
          Snoozed until {wakeLabel(item.snoozedUntil)}
        </Text>
      ) : null}
      {item.body ? (
        <Text className="text-foreground/90 text-base leading-6 font-normal">
          {item.body}
        </Text>
      ) : null}
    </View>
    {item.blocks?.length ? (
      <ItemBlocks blocks={item.blocks} onOpen={onOpen} />
    ) : null}
  </View>
);
