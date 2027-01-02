import { LegendList } from "@legendapp/list/react-native";
import { targetOf } from "@rebots/client/triage";
import { EMPTY_COPY } from "@rebots/client/views";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import type { BottomSheetRef } from "heroui-native/bottom-sheet";
import { useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { PullToRefresh } from "@/components/ui/pull-to-refresh";
import { haptics } from "@/lib/haptics";
import { hideSplash } from "@/lib/splash";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/lib/trpc";
import { useNow } from "@/lib/use-now";
import { selectItem, useSelectedItem } from "@/panes/selected";
import { useOpenItem } from "@/panes/use-open-item";
import { usePanes } from "@/panes/use-panes";

import { Elsewhere } from "./elsewhere";
import { InboxRow } from "./inbox-row";
import { useInboxPlace } from "./place";
import { toRows } from "./row-data";
import type { RowData } from "./row-data";
import { RowMenu } from "./row-menu";
import { useInboxList } from "./use-inbox-list";
import { useTriage } from "./use-triage";

const isAndroid = process.env.EXPO_OS === "android";

const keyOf = (row: RowData) => row.id;

/** Between two rows, from the text of the first to its end. */
const RowSeparator = () => <View className="bg-border ms-16 me-4 h-px" />;

/** After the last row, the way to more of them. */
const ListEnd = ({
  next,
  cut,
  isLoading,
  show,
}: ReturnType<typeof useInboxList>["more"]) => {
  if (cut) {
    return (
      <Text className="text-muted px-4 py-3 text-sm font-normal">{cut}</Text>
    );
  }
  return next > 0 ? (
    <View className="p-4">
      <Button variant="secondary" isDisabled={isLoading} onPress={show}>
        {isLoading ? "Loading…" : `Show ${next} more`}
      </Button>
    </View>
  ) : null;
};

/** One view of the inbox as rows. */
export const InboxList = ({
  heading,
}: {
  /** The page's title, where the header has no room for it. */
  heading: string | undefined;
}) => {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const place = useInboxPlace();
  const list = useInboxList(place);
  const now = useNow(60_000);
  const menu = useRef<BottomSheetRef>(null);
  const [asked, setAsked] = useState<RowData>();
  const { isWide } = usePanes();
  const selectedId = useSelectedItem();
  const openItem = useOpenItem();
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
      toast.error({ title: "Couldn't reach the inbox" });
    }
  };

  const more = (row: RowData) => {
    haptics.select();
    setAsked(row);
    menu.current?.present();
  };

  const empty = EMPTY_COPY[place.view];
  return (
    <>
      <LegendList
        data={rows}
        // All that a row reads besides its own data: the list draws it again for nothing else.
        extraData={`${isWide} ${selectedId}`}
        keyExtractor={keyOf}
        estimatedItemSize={72}
        recycleItems
        // Clear of the camera, and of the column where an iPhone Duo keeps its clock and its bars.
        contentContainerStyle={{
          paddingLeft: insets.left,
          paddingRight: isWide ? 0 : insets.right,
        }}
        contentInsetAdjustmentBehavior="automatic"
        onLoad={hideSplash}
        refreshControl={<PullToRefresh onPull={() => list.refetch()} />}
        ListHeaderComponent={
          heading ? (
            <Text
              accessibilityRole="header"
              className="text-foreground px-4 pt-1 pb-2 text-xl font-semibold"
            >
              {heading}
            </Text>
          ) : null
        }
        ListEmptyComponent={
          list.isPending ? null : (
            <View className="gap-6 px-4 py-6">
              <View className="gap-1">
                <Text className="text-foreground text-base font-medium">
                  {empty.title}
                </Text>
                <Text className="text-muted text-base font-normal">
                  {empty.body}
                </Text>
              </View>
              {place.view === "needs" ? <Elsewhere isTinted /> : null}
            </View>
          )
        }
        ItemSeparatorComponent={RowSeparator}
        ListFooterComponent={<ListEnd {...list.more} />}
        renderItem={({ item }: { item: RowData }) => (
          <InboxRow
            row={item}
            isSelected={item.id === selectedId}
            onOpen={isWide ? selectItem : undefined}
            onSnooze={snooze}
            onDismiss={dismiss}
            onMore={more}
          />
        )}
      />
      {isAndroid ? (
        <RowMenu ref={menu} row={asked} onSnooze={snooze} onDismiss={dismiss} />
      ) : null}
    </>
  );
};
