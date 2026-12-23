import { SegmentedControl } from "@expo/ui/community/segmented-control";
import { LegendList } from "@legendapp/list/react-native";
import { targetOf } from "@rebots/client/triage";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, RefreshControl, Text, View } from "react-native";

import { isAnswerable } from "@/deck/swipes";
import { InboxToolbar } from "@/inbox/inbox-toolbar";
import { InboxRow } from "@/inbox/inbox-row";
import { goToPlace, useInboxPlace } from "@/inbox/place";
import { toRows } from "@/inbox/row-data";
import type { RowData } from "@/inbox/row-data";
import { useInboxList } from "@/inbox/use-inbox-list";
import { useTriage } from "@/inbox/use-triage";
import { EMPTY_COPY, VIEWS } from "@/inbox/views";
import { hideSplash } from "@/lib/splash";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/lib/trpc";
import { useNow } from "@/lib/use-now";

const VIEW_LABELS = VIEWS.map(({ label }) => label);
const keyOf = (row: RowData) => row.id;

const InboxScreen = () => {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  const place = useInboxPlace();
  const list = useInboxList(place);
  const sources = useQuery(trpc.sources.list.queryOptions());
  const now = useNow(60_000);
  const [pulling, setPulling] = useState(false);
  const openItem = (id: string) =>
    router.push({ pathname: "/item/[id]", params: { id } });
  const triage = useTriage({ reopen: openItem });
  const rows = useMemo(() => toRows(list.items, now), [list.items, now]);

  useEffect(() => {
    if (list.data?.length === 0 || list.isError) {
      hideSplash();
    }
  }, [list.data, list.isError]);

  const snooze = (id: string) =>
    router.push({ pathname: "/snooze/[id]", params: { id } });

  const dismiss = async (id: string) => {
    try {
      // The version that comes with the item says which question is being dismissed.
      const item = await queryClient.ensureQueryData(
        trpc.inbox.get.queryOptions({ id })
      );
      await triage.dismiss(targetOf(item));
    } catch {
      toast.error({ title: "Couldn't reach the inbox. Try again." });
    }
  };

  const more = (id: string) =>
    Alert.alert("This ask", undefined, [
      {
        text: "Dismiss",
        onPress: () => {
          dismiss(id);
        },
      },
      { text: "Snooze", onPress: () => snooze(id) },
      { text: "Cancel", style: "cancel" },
    ]);

  const empty = EMPTY_COPY[place.view];
  return (
    <>
      <LegendList
        data={rows}
        keyExtractor={keyOf}
        estimatedItemSize={72}
        recycleItems
        contentInsetAdjustmentBehavior="automatic"
        onLoad={hideSplash}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={async () => {
              setPulling(true);
              await list.refetch();
              setPulling(false);
            }}
          />
        }
        ListHeaderComponent={
          <View className="px-4 pt-1 pb-2">
            <SegmentedControl
              values={VIEW_LABELS}
              selectedIndex={VIEWS.findIndex(({ view }) => view === place.view)}
              onChange={({ nativeEvent }) => {
                const next = VIEWS[nativeEvent.selectedSegmentIndex];
                if (next) {
                  goToPlace({ view: next.view });
                }
              }}
            />
          </View>
        }
        ListEmptyComponent={
          list.isPending ? null : (
            <View className="gap-1 px-4 py-6">
              <Text className="text-foreground text-base font-medium">
                {empty.title}
              </Text>
              <Text className="text-muted text-base">{empty.body}</Text>
            </View>
          )
        }
        renderItem={({ item }: { item: RowData }) => (
          <InboxRow
            row={item}
            onSnooze={snooze}
            onDismiss={dismiss}
            onMore={more}
          />
        )}
      />
      <Stack.Screen
        options={{
          title:
            sources.data?.find(({ id }) => id === place.sourceId)?.name ??
            "Inbox",
        }}
      />
      <InboxToolbar
        sources={sources.data ?? []}
        selected={place.sourceId}
        onSelect={(sourceId) => goToPlace({ sourceId })}
        onOpenDeck={
          place.view === "needs" && list.items.some(isAnswerable)
            ? () => router.push("/deck")
            : undefined
        }
      />
    </>
  );
};

export default InboxScreen;
