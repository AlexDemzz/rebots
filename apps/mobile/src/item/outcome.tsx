import { relativeTime, shortTime } from "@rebots/client/format";
import { READ_ANSWERS_MESSAGE } from "@rebots/client/install";
import { isReadUpdate, outcomeLine } from "@rebots/client/outcome";
import type { ItemDetailData } from "@rebots/client/types";
import { Link } from "expo-router";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { useIsAhead } from "@/lib/use-now";
import { TONE_CLASS } from "@/theme/tones";

const SourceLink = ({
  sourceId,
  children,
}: {
  sourceId: string;
  children: ReactNode;
}) => (
  <Link
    // Back to the tabs and into the source: a push would lay a second set of tabs over the item.
    dismissTo
    withAnchor
    href={{ pathname: "/sources/[sourceId]", params: { sourceId } }}
    className="text-foreground font-medium underline"
  >
    {children}
  </Link>
);

const DeliveryDetail = ({
  item,
  onRetry,
}: {
  item: ItemDetailData;
  onRetry: (deliveryId: string) => void;
}) => {
  const [latest] = item.deliveries;
  if (item.status !== "answered") {
    return null;
  }
  if (item.deliveryState === "failed" && latest) {
    return (
      <View className="items-start gap-3">
        <Text className="text-danger text-base font-normal">
          {latest.lastError ?? "The webhook refused the answer."}{" "}
          <SourceLink sourceId={item.source.id}>Check the webhook</SourceLink>
        </Text>
        <Button variant="secondary" onPress={() => onRetry(latest.id)}>
          Retry now
        </Button>
      </View>
    );
  }
  if (item.deliveryState === "not_sent") {
    return (
      <Text className="text-danger text-base font-normal">
        The webhook is paused. {item.source.name} gets it the next time it
        checks Re:bots.{" "}
        <SourceLink sourceId={item.source.id}>Turn it on again</SourceLink>
      </Text>
    );
  }
  if (item.deliveryState === "awaiting_pickup") {
    return (
      <Text className="text-muted text-base font-normal">
        {item.source.name} gets it the next time it checks Re:bots. To have it
        check now, tell it “{READ_ANSWERS_MESSAGE}”{" "}
        <SourceLink sourceId={item.source.id}>Set up a webhook</SourceLink>
      </Text>
    );
  }
  if (item.deliveryState === "retrying" && latest?.nextAttemptAt) {
    return (
      <Text className="text-warning text-base font-normal">
        {latest.lastError ?? "No answer from the webhook."} Next try{" "}
        {relativeTime(latest.nextAttemptAt)}.
      </Text>
    );
  }
  return null;
};

/** How a settled item ended, and what can still be done about it. */
export const Outcome = ({
  item,
  onUndo,
  onClose,
  onRetry,
}: {
  item: ItemDetailData;
  onUndo: () => void;
  onClose: () => void;
  onRetry: (deliveryId: string) => void;
}) => {
  const canStillUndo = useIsAhead(item.undoUntil);
  const line = outcomeLine({ ...item, sourceName: item.source.name });
  const canUndo =
    (item.status === "answered" || isReadUpdate(item)) && canStillUndo;
  const canClose = item.status === "answered" || item.status === "delivered";

  return (
    <View
      accessibilityLabel="Outcome"
      className="border-border gap-3 border-t pt-5"
    >
      {line ? (
        <Text className={`text-base font-normal ${TONE_CLASS[line.tone]}`}>
          <Text className="text-foreground font-medium">{line.text}</Text>
          {item.answeredAt ? ` · ${shortTime(item.answeredAt)}` : null}
        </Text>
      ) : null}
      {item.answer?.text ? (
        <View className="border-border border-s-2 ps-3">
          <Text className="text-muted text-base leading-6 font-normal">
            {item.answer.text}
          </Text>
        </View>
      ) : null}
      <DeliveryDetail item={item} onRetry={onRetry} />
      {canUndo || canClose ? (
        <View className="flex-row gap-2">
          {canUndo ? (
            <Button variant="secondary" onPress={onUndo}>
              Undo
            </Button>
          ) : null}
          {canClose ? (
            <Button variant="secondary" onPress={onClose}>
              Close
            </Button>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};
