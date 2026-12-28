import { countOf, pickupLine } from "@rebots/client/format";
import type { SourceDetail } from "@rebots/client/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { confirm } from "@/components/ui/confirm";
import { Group, GroupRow } from "@/components/ui/group";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import { Icon } from "@/components/ui/icon";
import { SourceTile } from "@/components/ui/source-tile";
import { goToPlace } from "@/inbox/place";
import { toast } from "@/lib/toast";
import { useTRPC } from "@/lib/trpc";
import { useNow } from "@/lib/use-now";
import { activity } from "@/sources/describe";
import { SourceScreen } from "@/sources/source-screen";

const instantAnswers = (source: SourceDetail) => {
  if (!source.replyUrl) {
    return "Off";
  }
  return source.replyDisabledAt ? "Paused" : "On";
};

const PausedAlert = ({ source }: { source: SourceDetail }) => {
  const title = "Instant answers are paused";
  const reason = source.replyDisabledReason ?? "The webhook said it is gone.";
  const fix =
    "Until it works, your bot gets its answers the next time it uses Re:bots.";
  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLabel={`${title}. ${reason}. ${fix}`}
      className="bg-danger-fill border-danger-edge flex-row gap-3 rounded-4xl border p-4"
    >
      {/* As high as a line of the title, to stand on its middle. */}
      <View className="h-6 justify-center">
        <Icon name="warning" color="danger" />
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-danger text-base font-medium">{title}</Text>
        <Text className="text-foreground text-sm leading-5 font-normal">
          {reason}
        </Text>
        <Text className="text-foreground text-sm leading-5 font-normal">
          {fix}
        </Text>
      </View>
    </View>
  );
};

const DisconnectRow = ({ source }: { source: SourceDetail }) => {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  const remove = useMutation(
    trpc.sources.delete.mutationOptions({
      onSuccess: async () => {
        goToPlace({ sourceId: undefined });
        router.dismissTo("/sources");
        queryClient.setQueryData(trpc.sources.list.queryKey(), (sources) =>
          sources?.filter(({ id }) => id !== source.id)
        );
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: trpc.sources.list.queryKey(),
          }),
          queryClient.invalidateQueries({ queryKey: trpc.inbox.pathKey() }),
        ]);
      },
      onError: (error) =>
        toast.error({
          title: `${source.name} wasn't deleted`,
          description: error.message,
        }),
    })
  );
  const ask = () =>
    confirm({
      title: `Delete ${source.name}?`,
      message:
        source.itemCount === 0
          ? "Its bots lose access to Re:bots. This can't be undone."
          : `Its ${countOf(source.itemCount, "item", "items")} and their history go too, and its bots lose access to Re:bots. This can't be undone.`,
      cancel: "Keep it",
      action: "Delete",
      isDestructive: true,
      onConfirm: () => remove.mutate({ id: source.id }),
    });
  return (
    <GroupRow
      tone="danger"
      title={remove.isPending ? "Deleting…" : `Delete ${source.name}`}
      isDisabled={remove.isPending}
      onPress={ask}
    />
  );
};

const SourceDetailContent = ({ source }: { source: SourceDetail }) => {
  const router = useRouter();
  const now = useNow(60_000);
  const params = { sourceId: source.id };
  const { filed, call } = activity(source, now);
  return (
    <GroupedScreen>
      {/* The page writes the name itself. This one is for the back button of the next. */}
      <Stack.Screen options={{ title: source.name, headerTitle: "" }} />
      <View className="items-start gap-4">
        <SourceTile source={source} size="lg" />
        <View className="gap-1">
          <Text
            accessibilityRole="header"
            className="text-foreground text-2xl font-semibold"
          >
            {source.name}
          </Text>
          <Text className="text-muted text-base font-normal">{filed}</Text>
          <Text className="text-muted text-base font-normal">{call}</Text>
        </View>
        <Button
          variant="secondary"
          onPress={() => {
            goToPlace({ view: "needs", sourceId: source.id });
            router.navigate("/");
          }}
        >
          Open inbox
        </Button>
      </View>

      {source.replyDisabledAt ? <PausedAlert source={source} /> : null}

      <Group>
        <GroupRow
          title="Platform and name"
          accessory="chevron"
          onPress={() =>
            router.navigate({
              pathname: "/sources/[sourceId]/identity",
              params,
            })
          }
        />
        <GroupRow
          title="Connect another bot"
          accessory="chevron"
          onPress={() =>
            router.navigate({ pathname: "/sources/[sourceId]/connect", params })
          }
        />
      </Group>

      <Group
        footer={
          source.replyUrl && !source.replyDisabledAt
            ? undefined
            : pickupLine(source.answersCheckedAt, now)
        }
      >
        <GroupRow
          title="Instant answers"
          value={instantAnswers(source)}
          valueTone={source.replyDisabledAt ? "danger" : "muted"}
          accessory="chevron"
          onPress={() =>
            router.navigate({ pathname: "/sources/[sourceId]/answers", params })
          }
        />
      </Group>

      <Group footer="Its questions and answers go too, and its bots lose access to Re:bots.">
        <DisconnectRow source={source} />
      </Group>
    </GroupedScreen>
  );
};

const SourceDetailScreen = () => (
  <SourceScreen>
    {(source) => <SourceDetailContent source={source} />}
  </SourceScreen>
);

export default SourceDetailScreen;
