import { recentlyAdvanced, targetOf } from "@rebots/client/triage";
import { useQueries } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { useEffect, useEffectEvent, useState } from "react";
import { Text, View } from "react-native";
import { useSharedValue } from "react-native-reanimated";

import { Button } from "@/components/ui/button";
import { LiquidRelease } from "@/components/ui/liquid-release";
import { DeckActions } from "@/deck/deck-actions";
import { DeckCard } from "@/deck/deck-card";
import { AnswerStamp, SnoozeStamp } from "@/deck/stamps";
import { SwipeCard } from "@/deck/swipe-card";
import type { SwipeSide } from "@/deck/swipe-card";
import {
  choicesOf,
  isAnswerable,
  orderCards,
  swipeAnswer,
  swipeSnooze,
} from "@/deck/swipes";
import { useInboxPlace } from "@/inbox/place";
import { useInboxList } from "@/inbox/use-inbox-list";
import { useTriage } from "@/inbox/use-triage";
import { useTRPC } from "@/lib/trpc";
import { useNow } from "@/lib/use-now";

const CARDS_SHOWN = 3;

const AllClear = ({ onLeave }: { onLeave: () => void }) => (
  <View className="flex-1 items-center justify-center gap-6 px-8 pb-24">
    <LiquidRelease size={96} />
    <View className="items-center gap-1">
      <Text className="text-foreground text-xl font-medium">All clear</Text>
      <Text className="text-muted text-center text-base">
        Nothing needs you. New asks from your bots land in the inbox.
      </Text>
    </View>
    <Button variant="secondary" onPress={onLeave}>
      Back to the inbox
    </Button>
  </View>
);

/** The asks as a pile of cards, one decision at a time. */
const DeckScreen = () => {
  const trpc = useTRPC();
  const router = useRouter();
  const { sourceId } = useInboxPlace();
  const list = useInboxList({ view: "needs", sourceId });
  const now = useNow(30_000);
  const progress = useSharedValue(0);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const triage = useTriage({ reopen: setCurrentId });

  const cards = orderCards(list.items.filter(isAnswerable), currentId);
  const shown = cards.slice(0, CARDS_SHOWN);
  const [top] = cards;
  const topId = top?.id;
  const details = useQueries({
    queries: shown.map(({ id }) => trpc.inbox.get.queryOptions({ id })),
  });
  const detail = details[0]?.data;

  // The top card stays on top, whatever a refresh puts before it.
  if (topId !== undefined && topId !== currentId) {
    setCurrentId(topId);
  }

  const { markSeen } = triage;
  const arrive = useEffectEvent((id: string) => {
    // The pile has moved up: the new top card starts from rest.
    progress.set(0);
    const item = cards.find((card) => card.id === id);
    if (item) {
      markSeen(item);
    }
  });
  useEffect(() => {
    if (topId) {
      arrive(topId);
    }
  }, [topId]);

  const choose = (action: string) => {
    if (detail && !recentlyAdvanced()) {
      triage.answer(targetOf(detail), action, null);
    }
  };

  const swipe = (side: SwipeSide) => {
    if (!top) {
      return;
    }
    if (side === "left") {
      const snooze = swipeSnooze(top, new Date());
      if (snooze) {
        triage.snooze(top, snooze.until, top.snoozedUntil);
      }
      return;
    }
    const answer = swipeAnswer(top);
    if (answer && detail) {
      triage.answer(targetOf(detail), answer.action, null);
    }
  };

  const openItem = (id: string) =>
    router.push({ pathname: "/item/[id]", params: { id } });

  return (
    <View className="bg-background flex-1">
      <Stack.Screen
        options={{ title: cards.length > 0 ? `${cards.length} left` : "" }}
      />
      {top ? (
        <>
          <View className="mx-4 mt-3 mb-10 flex-1">
            {shown.map((item, depth) => {
              const answer = swipeAnswer(item);
              const snooze = swipeSnooze(item, new Date(now));
              return (
                <SwipeCard
                  key={item.id}
                  depth={depth}
                  progress={progress}
                  // Until the item is there, nothing says which version of it is answered.
                  right={
                    answer && details[depth]?.data ? (
                      <AnswerStamp label={answer.label} />
                    ) : null
                  }
                  left={snooze ? <SnoozeStamp label={snooze.label} /> : null}
                  onSwipe={swipe}
                >
                  <DeckCard
                    item={item}
                    detail={details[depth]?.data}
                    now={now}
                  />
                </SwipeCard>
              );
            })}
          </View>
          <View className="pb-safe-offset-2 px-4">
            <DeckActions
              choices={choicesOf(top)}
              isDisabled={!detail}
              onChoose={choose}
              onSnooze={() =>
                router.push({
                  pathname: "/snooze/[id]",
                  params: { id: top.id },
                })
              }
              onReply={top.allowText ? () => openItem(top.id) : undefined}
            />
          </View>
        </>
      ) : null}
      {!top && list.data ? <AllClear onLeave={() => router.back()} /> : null}
    </View>
  );
};

export default DeckScreen;
