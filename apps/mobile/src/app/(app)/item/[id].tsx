import { recentlyAdvanced, targetOf } from "@rebots/client/triage";
import {
  Stack,
  useIsPreview,
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from "expo-router";
import type { NativeStackNavigationProp } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import { AccessibilityInfo, Keyboard, View } from "react-native";
import type { HostInstance } from "react-native";
import { KeyboardChatScrollView } from "react-native-keyboard-controller";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { isAnswerable } from "@/deck/swipes";
import { useInboxLayout } from "@/inbox/layout";
import { onLeaving } from "@/inbox/leaving";
import { useInboxPlace } from "@/inbox/place";
import { useTriage } from "@/inbox/use-triage";
import { AnswerDock, useDockOverlap } from "@/item/answer-dock";
import { Answers } from "@/item/answers";
import { ItemContent } from "@/item/item-content";
import { ItemHeading } from "@/item/item-heading";
import { ItemMissing, ItemSkeleton } from "@/item/item-states";
import { ItemToolbar } from "@/item/item-toolbar";
import { Outcome } from "@/item/outcome";
import { useItem, usePrefetchItems } from "@/item/use-item";
import { openUrl } from "@/lib/open-url";
import { trpcErrorCode } from "@/lib/query-client";

const isIos = process.env.EXPO_OS === "ios";

/** Why there is no more to show than the question, or that the rest is on its way. */
const Rest = ({
  detail,
  hasTitle,
}: {
  detail: ReturnType<typeof useItem>["detail"];
  hasTitle: boolean;
}) => {
  if (trpcErrorCode(detail.error) === "NOT_FOUND") {
    return (
      <ItemMissing title="This ask no longer exists">
        Its source may have been disconnected.
      </ItemMissing>
    );
  }
  if (detail.fetchStatus === "paused") {
    return (
      <ItemMissing title="You're offline">
        This ask is not saved on your phone yet. It opens once you are online.
      </ItemMissing>
    );
  }
  if (detail.isError) {
    return (
      <ItemMissing
        title="Unable to load this ask"
        onRetry={() => detail.refetch()}
      >
        Check your connection and try again.
      </ItemMissing>
    );
  }
  return <ItemSkeleton hasTitle={hasTitle} />;
};

const ItemScreen = () => {
  const { id, reply } = useLocalSearchParams<{ id: string; reply?: string }>();
  const router = useRouter();
  const navigation =
    useNavigation<
      NativeStackNavigationProp<{ item: { id: string; reply?: string } }>
    >();
  const isPreview = useIsPreview();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const dockOverlap = useDockOverlap();
  const dockHeight = useSharedValue(0);
  const title = useRef<HostInstance>(null);
  const { detail, known, seenAt, next, previous } = useItem(id);
  const { view } = useInboxPlace();
  const isFromCards = useInboxLayout() === "cards" && view === "needs";
  const triage = useTriage({
    reopen: (itemId) =>
      router.push({ pathname: "/item/[id]", params: { id: itemId } }),
  });
  usePrefetchItems(next?.id, previous?.id);

  const item = detail.data;
  const canAnswer = known !== undefined && isAnswerable(known);

  const moveOn = useEffectEvent((leftId: string) => {
    if (leftId !== id) {
      return;
    }
    Keyboard.dismiss();
    // Opened from the pile, it goes back to it: the next ask is the card on top.
    if (next && !isFromCards) {
      // This screen's own params: a sheet may still be over it.
      navigation.setParams({ id: next.id, reply: undefined });
    } else {
      navigation.goBack();
    }
  });
  useEffect(() => onLeaving(moveOn), []);

  const { markSeen } = triage;
  const isUnseen = known !== undefined && !seenAt;
  useEffect(() => {
    if (isUnseen && !isPreview) {
      markSeen({ id, seenAt: null });
    }
  }, [id, isUnseen, isPreview, markSeen]);

  // Screen readers stay where the last question was: take them to the new one.
  const openedId = useRef(id);
  useEffect(() => {
    if (openedId.current !== id && title.current) {
      openedId.current = id;
      AccessibilityInfo.sendAccessibilityEvent(title.current, "focus");
    }
  }, [id]);

  // Real height at the end of the content, not an inset: the scroll view would follow one that grows.
  const underDock = useAnimatedStyle(() => ({
    // iOS already keeps the home indicator clear, and the dock covers it too.
    height: Math.max(0, dockHeight.get() - (isIos ? insets.bottom : 0)),
  }));

  const page = known?.openUrl;
  return (
    <View className="bg-surface flex-1">
      <KeyboardChatScrollView
        // Each item opens at its top.
        key={id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="w-full max-w-160 gap-5 self-center px-4 pt-3"
        offset={dockOverlap}
        keyboardLiftBehavior="whenAtEnd"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
      >
        {known ? <ItemContent item={known} titleRef={title} /> : null}
        {item && !canAnswer ? (
          <Outcome
            item={item}
            onUndo={() => triage.undo(id, item.answer?.text)}
            onClose={() => triage.close(targetOf(item))}
            onRetry={(deliveryId) => triage.retry(deliveryId)}
          />
        ) : null}
        {item ? null : <Rest detail={detail} hasTitle={known !== undefined} />}
        <Animated.View style={underDock} />
      </KeyboardChatScrollView>
      {item && canAnswer ? (
        <AnswerDock headerHeight={headerHeight} height={dockHeight}>
          <Answers
            key={id}
            item={item}
            isWriting={reply !== undefined}
            onAnswer={(action, text) =>
              triage.answer(targetOf(item), action, text)
            }
          />
        </AnswerDock>
      ) : null}
      {known ? (
        <>
          <Stack.Title asChild>
            <ItemHeading
              source={known.source}
              bot={known.bot}
              createdAt={known.createdAt}
              tools={(canAnswer ? 2 : 0) + (page ? 1 : 0)}
            />
          </Stack.Title>
          <ItemToolbar
            item={known}
            isAnswerable={canAnswer}
            onOpen={page ? () => openUrl(page) : undefined}
            onSnooze={(until) =>
              triage.snooze(known, until, known.snoozedUntil)
            }
            onPickTime={() =>
              router.push({ pathname: "/snooze/[id]", params: { id } })
            }
            onDismiss={
              item
                ? () => {
                    if (!recentlyAdvanced()) {
                      triage.dismiss(targetOf(item));
                    }
                  }
                : undefined
            }
          />
        </>
      ) : null}
    </View>
  );
};

export default ItemScreen;
