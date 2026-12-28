import { recentlyAdvanced, targetOf } from "@rebots/client/triage";
import type { ItemAction } from "@rebots/db/inbox-types";
import { useQueries } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { GestureDetector } from "react-native-gesture-handler";

import { Icon } from "@/components/ui/icon";
import { useInboxList } from "@/inbox/use-inbox-list";
import { useTriage } from "@/inbox/use-triage";
import { useTRPC } from "@/lib/trpc";
import { useNow } from "@/lib/use-now";

import { AllClear } from "./all-clear";
import { DeckActions } from "./deck-actions";
import { DeckCard } from "./deck-card";
import { AnswerStamp, SnoozeStamp } from "./stamps";
import { SwipeCard, usePile, useSwipeGesture } from "./swipe-card";
import type { SwipeSide } from "./swipe-card";
import { isAnswerable, orderCards, swipeAnswer, swipeSnooze } from "./swipes";

const CARDS_SHOWN = 3;

/** The asks as a pile of cards, one decision at a time. */
export const Deck = ({ sourceId }: { sourceId: string | undefined }) => {
  // Read here and not passed down: an undone card must be in the list when it is put back on top.
  const { items } = useInboxList({ view: "needs", sourceId });
  const trpc = useTRPC();
  const router = useRouter();
  const now = useNow(30_000);
  const [currentId, setCurrentId] = useState<string | null>(null);
  /** The answer of a button, while its card is on the way out. */
  const [chosen, setChosen] = useState<ItemAction | null>(null);
  const exits = useRef(new Map<string, SwipeSide>());
  const pile = usePile();
  const triage = useTriage({
    reopen: (id) => {
      pile.bringBack(id, exits.current.get(id) ?? "right");
      setCurrentId(id);
    },
  });

  const cards = orderCards(items.filter(isAnswerable), currentId);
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

  const choose = (id: string) => {
    const action = top && top.actions.find((choice) => choice.id === id);
    if (action && detail && !chosen && !recentlyAdvanced()) {
      setChosen(action);
      pile.send(top.id, "right");
    }
  };

  const leave = (side: SwipeSide) => {
    setChosen(null);
    if (!top) {
      return;
    }
    exits.current.set(top.id, side);
    if (side === "left") {
      const snooze = swipeSnooze(top, new Date());
      if (snooze) {
        triage.snooze(top, snooze.until, top.snoozedUntil);
      }
      return;
    }
    const action = chosen?.id ?? swipeAnswer(top)?.action;
    if (action && detail) {
      triage.answer(
        targetOf(detail),
        action,
        null,
        chosen ? "button" : "swipe"
      );
    }
  };

  const gesture = useSwipeGesture({
    pile,
    topId,
    // Until the item is there, nothing says which version of it is answered.
    canRight: Boolean(top && swipeAnswer(top) && detail),
    canLeft: Boolean(top && swipeSnooze(top, new Date(now))),
    // Caught on its way out for a button: from here the finger decides.
    onGrab: () => setChosen(null),
    onLeave: leave,
  });

  const { markSeen } = triage;
  const arrive = useEffectEvent((id: string) => {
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

  const writeReply = (id: string) =>
    router.push({ pathname: "/item/[id]", params: { id, reply: "1" } });
  const openItem = (id: string) =>
    router.push({ pathname: "/item/[id]", params: { id } });
  const pickTime = (id: string) =>
    router.push({ pathname: "/snooze/[id]", params: { id } });

  // Answered, but their bot never got it. They need the owner too, and no swipe settles them.
  const [undelivered, ...others] = items.filter((item) => !isAnswerable(item));

  return (
    <View className="flex-1">
      {undelivered ? (
        <Pressable
          accessibilityRole="button"
          className="active:bg-pressed min-h-11 flex-row items-center gap-2 px-4"
          onPress={() => openItem(undelivered.id)}
        >
          <Icon name="warning" size={15} color="danger" />
          <Text className="text-danger flex-1 text-sm font-normal">
            {others.length > 0
              ? `${others.length + 1} answers weren't delivered`
              : "1 answer wasn't delivered"}
          </Text>
          <Icon name="chevron" size={13} color="muted" />
        </Pressable>
      ) : null}
      {top ? (
        <GestureDetector gesture={gesture}>
          <View className="flex-1">
            {/* The room above is for the corner of a tilted card, which the title would cut. */}
            <View className="mx-4 mt-7 mb-8 flex-1">
              {shown.map((item, depth) => {
                const answer = swipeAnswer(item);
                const snooze = swipeSnooze(item, new Date(now));
                return (
                  <SwipeCard
                    key={item.id}
                    id={item.id}
                    depth={depth}
                    topId={top.id}
                    pile={pile}
                    right={
                      (depth === 0 && chosen) || answer ? (
                        <AnswerStamp
                          label={
                            (depth === 0 && chosen?.label) ||
                            answer?.label ||
                            ""
                          }
                          style={
                            depth === 0 && chosen
                              ? (chosen.style ?? "default")
                              : "primary"
                          }
                        />
                      ) : null
                    }
                    left={snooze ? <SnoozeStamp label={snooze.label} /> : null}
                  >
                    <DeckCard
                      item={item}
                      detail={details[depth]?.data}
                      now={now}
                      onOpen={openItem}
                      onReply={writeReply}
                      onSnooze={pickTime}
                    />
                  </SwipeCard>
                );
              })}
            </View>
            <View className="px-4">
              <DeckActions
                // Its sheet belongs to one ask.
                key={top.id}
                question={top.title}
                choices={top.actions}
                isDisabled={!detail || chosen !== null}
                onChoose={choose}
                onReply={top.allowText ? () => writeReply(top.id) : undefined}
              />
            </View>
          </View>
        </GestureDetector>
      ) : (
        <AllClear />
      )}
    </View>
  );
};
