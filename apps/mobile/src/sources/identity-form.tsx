import { SOURCE_NAME_MAX } from "@rebots/db/inbox-types";
import type { SourceIdentity } from "@rebots/db/inbox-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "heroui-native/utils";
import { Pressable, Text, View, useWindowDimensions } from "react-native";

import { GroupedField } from "@/components/ui/grouped-field";
import { SourceTile } from "@/components/ui/source-tile";
import { haptics } from "@/lib/haptics";
import { useTRPC } from "@/lib/trpc";
import { useOptimisticSave } from "@/lib/use-optimistic-save";
import { useSaveOnLeave, useSavedText } from "@/lib/use-saved-text";

import { PLATFORMS, ownName } from "./platforms";

type IdentifiedSource = SourceIdentity & { id: string };

const useSaveIdentity = (id: string) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const listKey = trpc.sources.list.queryKey();
  const sourceKey = trpc.sources.get.queryKey({ id });

  const save = useMutation(
    trpc.sources.updateIdentity.mutationOptions(
      useOptimisticSave<IdentifiedSource>({
        mutationKey: trpc.sources.updateIdentity.mutationKey(),
        scope: `source-identity-${id}`,
        queryKeys: [listKey, sourceKey],
        // The inbox shows the name and logo on each of the source's items.
        staleKeys: [trpc.sources.pathKey(), trpc.inbox.pathKey()],
        read: () => {
          const source = queryClient.getQueryData(sourceKey);
          return source && { id, name: source.name, logo: source.logo };
        },
        show: ({ name, logo }) => {
          queryClient.setQueryData(
            sourceKey,
            (source) => source && { ...source, name, logo }
          );
          queryClient.setQueryData(listKey, (sources) =>
            sources?.map((source) =>
              source.id === id ? { ...source, name, logo } : source
            )
          );
        },
        retry: (values) => save.mutate(values),
      })
    )
  );
  return save.mutate;
};

const PlatformTile = ({
  source,
  label,
  isSelected,
  className,
  onPress,
}: {
  source: SourceIdentity;
  label: string;
  isSelected: boolean;
  className: string;
  onPress: () => void;
}) => (
  <View className={cn("p-1", className)}>
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: isSelected }}
      onPress={onPress}
      className={cn(
        "bg-surface active:bg-pressed min-h-24 items-center justify-center gap-2 rounded-2xl border px-1 py-3",
        isSelected ? "border-foreground" : "border-hairline"
      )}
    >
      <SourceTile source={source} />
      <Text
        numberOfLines={2}
        className={cn(
          "text-foreground text-center text-sm",
          isSelected ? "font-medium" : "font-normal"
        )}
      >
        {label}
      </Text>
    </Pressable>
  </View>
);

/** The platform and name of a source. Each change saves itself. Only "Other" asks for a name. */
export const IdentityForm = ({ source }: { source: IdentifiedSource }) => {
  const save = useSaveIdentity(source.id);
  const { fontScale } = useWindowDimensions();
  const width = fontScale > 1.35 ? "w-1/2" : "w-1/3";

  const name = useSavedText(source.name);

  const saveName = () => {
    if (source.logo !== null) {
      return;
    }
    // A source always has a name: an emptied field gets the old one back.
    const kept = name.read().trim() || source.name;
    name.write(kept);
    if (kept !== source.name) {
      save({ id: source.id, name: kept, logo: null });
    }
  };
  useSaveOnLeave(saveName);

  const pick = (next: SourceIdentity) => {
    if (next.logo === source.logo) {
      return;
    }
    haptics.select();
    save({ id: source.id, ...next });
  };

  return (
    <>
      <View className="gap-1.5">
        <Text
          accessibilityRole="header"
          className="text-muted px-4 text-sm font-medium"
        >
          Platform
        </Text>
        <View
          accessibilityRole="radiogroup"
          className="-mx-1 flex-row flex-wrap"
        >
          {PLATFORMS.map((platform) => (
            <PlatformTile
              key={platform.id}
              source={{ name: platform.name, logo: platform.id }}
              label={platform.name}
              isSelected={source.logo === platform.id}
              className={width}
              onPress={() => pick({ logo: platform.id, name: platform.name })}
            />
          ))}
          <PlatformTile
            source={{ name: ownName(source.name) || "Other", logo: null }}
            label="Other"
            isSelected={source.logo === null}
            className={width}
            onPress={() =>
              pick({ logo: null, name: ownName(source.name) || source.name })
            }
          />
        </View>
      </View>
      {source.logo === null ? (
        <GroupedField
          key={name.fieldKey}
          {...name.inputProps}
          label="Name"
          autoCapitalize="words"
          maxLength={SOURCE_NAME_MAX}
          placeholder="Home lab"
          onBlur={saveName}
        />
      ) : null}
    </>
  );
};
