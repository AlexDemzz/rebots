import { useQuery } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-screens/experimental";
import { useCSSVariable } from "uniwind";

import { Deck } from "@/deck/deck";
import { InboxList } from "@/inbox/inbox-list";
import { InboxToolbar } from "@/inbox/inbox-toolbar";
import { useInboxLayout } from "@/inbox/layout";
import { goToPlace, useInboxPlace } from "@/inbox/place";
import { useInboxList } from "@/inbox/use-inbox-list";
import { ViewSwitch } from "@/inbox/view-switch";
import { hideSplash } from "@/lib/splash";
import { useTRPC } from "@/lib/trpc";
import { useOfferNotifications } from "@/push/offer";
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
    <View className="android:px-safe bg-background flex-1">
      <ViewSwitch />
      {/* The one that counts the tab bar, which lies over the page on iOS. */}
      <SafeAreaView edges={BOTTOM} style={FILL}>
        {list.data ? <Deck sourceId={sourceId} /> : null}
      </SafeAreaView>
    </View>
  );
};

const InboxScreen = () => {
  useOfferNotifications();
  const trpc = useTRPC();
  const place = useInboxPlace();
  const isCards = useInboxLayout() === "cards";
  const { data: sources = [] } = useQuery(trpc.sources.list.queryOptions());
  const paper = String(useCSSVariable("--color-background"));
  const source = sources.find(({ id }) => id === place.sourceId);
  return (
    <>
      {isCards && place.view === "needs" ? (
        <CardsInbox sourceId={place.sourceId} />
      ) : (
        <InboxList header={<ViewSwitch />} />
      )}
      <Stack.Screen
        options={{
          ...(isCards ? CARDS_HEADER : TAB_ROOT),
          headerStyle:
            isCards && place.view === "needs"
              ? { backgroundColor: paper }
              : undefined,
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
