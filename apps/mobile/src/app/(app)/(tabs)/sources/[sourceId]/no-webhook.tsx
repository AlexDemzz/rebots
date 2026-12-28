import { CHECK_MESSAGE } from "@rebots/client/install";
import { useQuery } from "@tanstack/react-query";
import { useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";

import { CopyBlock } from "@/components/ui/copy-block";
import { GroupedScreen } from "@/components/ui/grouped-screen";
import { Waiting } from "@/components/ui/waiting";
import { useTRPC } from "@/lib/trpc";

/** For a bot that said it has a webhook when its owner finds none. It says so to Re:bots, and the screen before goes on. */
const NoWebhookScreen = () => {
  const trpc = useTRPC();
  const router = useRouter();
  const isFocused = useIsFocused();
  const { sourceId } = useLocalSearchParams<{ sourceId: string }>();
  // The same list as the screen before, which moves on with it.
  const { data } = useQuery({
    ...trpc.sources.list.queryOptions(),
    refetchInterval: isFocused ? 3000 : false,
  });
  const hasSaidSo =
    data?.find(({ id }) => id === sourceId)?.takesWebhook === false;
  useEffect(() => {
    // Going back acts on the screen in front, which can be the question that just came.
    if (hasSaidSo && isFocused) {
      router.back();
    }
  }, [hasSaidSo, isFocused, router]);

  return (
    <GroupedScreen>
      <CopyBlock
        label="Send this message to your bot"
        name="message"
        value={CHECK_MESSAGE}
        isMessage
      />
      <Waiting>Waiting for your bot…</Waiting>
    </GroupedScreen>
  );
};

export default NoWebhookScreen;
