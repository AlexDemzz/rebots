import { useQuery } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { cn } from "heroui-native/utils";
import { useEffect } from "react";
import { View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-screens/experimental";
import { useCSSVariable } from "uniwind";

import { useAskConsent } from "@/analytics/ask";
import { Deck } from "@/deck/deck";
import { InboxList } from "@/inbox/inbox-list";
import { InboxToolbar } from "@/inbox/inbox-toolbar";
import { useInboxLayout } from "@/inbox/layout";
import { goToPlace, useInboxPlace } from "@/inbox/place";
import { useInboxList } from "@/inbox/use-inbox-list";
import { ViewSwitch } from "@/inbox/view-switch";
import { hideSplash } from "@/lib/splash";
import { useTRPC } from "@/lib/trpc";
import { usePanes } from "@/panes/use-panes";
import { useOfferNotifications } from "@/push/offer";
import { centeredTitle, isTitleLeading } from "@/theme/page-width";
import { CARDS_HEADER, TAB_ROOT } from "@/theme/screen-options";

// Android's tab bar stands below the page, which must not leave its height a second time.
const BOTTOM = { bottom: process.env.EXPO_OS === "ios" };
const FILL = { flex: 1 };

/** What needs the owner, as a pile of cards. The other views have nothing to answer: they stay lists. */
const CardsInbox = ({ sourceId }: { sourceId: string | undefined }) => {
  const list = useInboxList({ view: "needs", sourceId });
  const isReady = Boolean(list.data) || list.isError;
  useEffect(() => {
    if (isReady) {
      hideSplash();
    }
  }, [isReady]);
  return (
    <View className="bg-background px-safe flex-1">
      {/* A tablet is wider than a card is good to throw. */}
      <View
        className={cn(
          "w-full flex-1 self-center",
          !isTitleLeading && "max-w-160"
        )}
      >
        <ViewSwitch />
        {/* The one that counts the tab bar, which lies over the page on iOS. */}
        <SafeAreaView edges={BOTTOM} style={FILL}>
          {list.data ? <Deck sourceId={sourceId} /> : null}
        </SafeAreaView>
      </View>
    </View>
  );
};

const InboxScreen = () => {
  useOfferNotifications();
  const trpc = useTRPC();
  const place = useInboxPlace();
  const isCards = useInboxLayout() === "cards";
  const isPile = isCards && place.view === "needs";
  const { isWide } = usePanes();
  const { width } = useWindowDimensions();
  const {
    data: sources = [],
    isSuccess,
    isFetchedAfterMount,
  } = useQuery(trpc.sources.list.queryOptions());
  useAskConsent(isSuccess && isFetchedAfterMount);
  const paper = String(useCSSVariable("--color-background"));
  const source = sources.find(({ id }) => id === place.sourceId);
  return (
    <>
      {isPile ? (
        <CardsInbox sourceId={place.sourceId} />
      ) : (
        <InboxList header={<ViewSwitch />} />
      )}
      <Stack.Screen
        options={{
          ...(isPile ? CARDS_HEADER : TAB_ROOT),
          // The tab bar of an iPad lies over the narrow list, and has the title in it.
          ...(isWide && !isTitleLeading && { headerLargeTitleEnabled: false }),
          ...centeredTitle(width, isCards),
          headerStyle: isPile ? { backgroundColor: paper } : undefined,
          headerLargeStyle: isPile ? { backgroundColor: paper } : undefined,
          // On an iPhone Duo the header starts below the top, and this shows above it.
          contentStyle: isPile ? { backgroundColor: paper } : undefined,
          title: source?.name ?? "Inbox",
        }}
      />
      <InboxToolbar
        sources={sources}
        selected={place.sourceId}
        onSelect={(sourceId) => goToPlace({ sourceId })}
      />
    </>
  );
};

export default InboxScreen;
