import { targetOf } from "@rebots/client/triage";
import { useIsPreview } from "expo-router";
import { cn } from "heroui-native/utils";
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
import { onLeaving } from "@/inbox/leaving";
import { useTriage } from "@/inbox/use-triage";
import { trpcErrorCode } from "@/lib/query-client";
import { useOpenItem } from "@/panes/use-open-item";

import { AnswerDock, useDockOverlap } from "./answer-dock";
import { Answers } from "./answers";
import { ItemContent } from "./item-content";
import { ItemMissing, ItemSkeleton } from "./item-states";
import { Outcome } from "./outcome";
import { useItem, usePrefetchItems } from "./use-item";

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
        This ask is not saved on this device yet. It opens once you are online.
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

/** An ask from its question to its answers, without its bar: a page of its own, or a pane beside the list. */
export const ItemView = ({
  id,
  isWriting = false,
  paneBottom,
  headerHeight,
  onLeave,
}: {
  id: string;
  /** Opened to write a reply. */
  isWriting?: boolean;
  /** Beside the list, in a pane that keeps clear of the screen's edges itself: what it leaves below. */
  paneBottom?: number;
  /** What the bar takes at the top. */
  headerHeight: number;
  /** The ask was answered or put off. `nextId` is the one that follows in the list. */
  onLeave: (nextId: string | undefined) => void;
}) => {
  const isPreview = useIsPreview();
  const insets = useSafeAreaInsets();
  const dockOverlap = useDockOverlap(paneBottom);
  const isPane = paneBottom !== undefined;
  const dockHeight = useSharedValue(0);
  const title = useRef<HostInstance>(null);
  const { detail, known, seenAt, next, previous } = useItem(id);
  const triage = useTriage({ reopen: useOpenItem() });
  usePrefetchItems(next?.id, previous?.id);

  const item = detail.data;
  const canAnswer = known !== undefined && isAnswerable(known);

  const moveOn = useEffectEvent((leftId: string) => {
    if (leftId !== id) {
      return;
    }
    Keyboard.dismiss();
    onLeave(next?.id);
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
    height: Math.max(
      0,
      dockHeight.get() - (isIos && !isPane ? insets.bottom : 0)
    ),
  }));

  return (
    <View className={cn("bg-surface flex-1", !isPane && "px-safe")}>
      <KeyboardChatScrollView
        // Each item opens at its top.
        key={id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerClassName="w-full max-w-168 gap-5 self-center px-4 pt-3"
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
        <AnswerDock
          headerHeight={headerHeight}
          height={dockHeight}
          paneBottom={paneBottom}
        >
          <Answers
            key={id}
            item={item}
            isWriting={isWriting}
            onAnswer={(action, text) =>
              triage.answer(
                targetOf(item),
                action,
                text,
                text ? "written" : "button"
              )
            }
          />
        </AnswerDock>
      ) : null}
    </View>
  );
};
