import { useQuery } from "@tanstack/react-query";
import { ActivityIndicator, Text, View } from "react-native";

import { GroupedForm } from "@/components/ui/grouped-screen";
import { useTRPC } from "@/lib/trpc";
import { NtfyForm } from "@/settings/ntfy-form";

const NtfyScreen = () => {
  const trpc = useTRPC();
  const { data, isError } = useQuery(trpc.settings.get.queryOptions());
  if (!data && !isError) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator />
      </View>
    );
  }
  return (
    <GroupedForm>
      <Text className="text-foreground px-4 text-base font-normal">
        {data
          ? "ntfy is a separate app that can also receive your new items, on devices without Re:bots. Install it, subscribe to a hard-to-guess topic, and enter that topic here. Anyone who knows the topic can read the titles, so don't use a short word."
          : "Unable to load the ntfy settings. Check your connection, then open this page again."}
      </Text>
      {data ? <NtfyForm saved={data} /> : null}
    </GroupedForm>
  );
};

export default NtfyScreen;
