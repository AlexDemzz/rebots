import { connectionNews } from "@rebots/client/connection";
import { CHECK_MESSAGE } from "@rebots/client/install";
import type { SourceListItem } from "@rebots/client/types";
import { webhookWorks } from "@rebots/client/webhook";
import { Stack, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AccessibilityInfo, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { Button } from "@/components/ui/button";
import { CopyBlock } from "@/components/ui/copy-block";
import { Group, GroupRow } from "@/components/ui/group";
import { GroupedForm, GroupedScreen } from "@/components/ui/grouped-screen";
import { SourceTile } from "@/components/ui/source-tile";
import { Waiting } from "@/components/ui/waiting";
import { goToPlace } from "@/inbox/place";
import { haptics } from "@/lib/haptics";
import { ConnectByMessage } from "@/sources/connect-lines";
import { PausedAlert } from "@/sources/paused-alert";
import { useConnection } from "@/sources/use-connection";
import { TurnOn } from "@/sources/webhook-form";

/** What takes the place of the step before, on the same screen. */
const Next = ({ children }: { children: ReactNode }) => (
  <Animated.View entering={FadeIn.duration(200)} className="gap-6">
    {children}
  </Animated.View>
);

/** For a bot that said a webhook can wake it. Told otherwise by its owner, it says so to Re:bots, and this step goes. */
const WebhookStep = ({ source }: { source: SourceListItem }) => {
  const [hasNone, setHasNone] = useState(false);
  if (hasNone) {
    return (
      <GroupedScreen>
        <Next>
          <CopyBlock
            label="Send this message to your bot"
            name="message"
            value={CHECK_MESSAGE}
            isMessage
            help="It checks for your answers 3 times a day instead."
          />
          <Waiting>Waiting for your bot…</Waiting>
          <Button
            size="lg"
            variant="secondary"
            onPress={() => setHasNone(false)}
          >
            Back to the webhook
          </Button>
        </Next>
      </GroupedScreen>
    );
  }
  return (
    <GroupedForm>
      <Next>
        {source.replyDisabledAt ? (
          <PausedAlert source={source} title="The webhook didn't work" />
        ) : (
          <Text className="text-foreground text-base font-normal">
            Your bot told you where its webhook URL and key are. Paste both
            here, so that each answer reaches it at once.
          </Text>
        )}
        <TurnOn source={source} label="Turn on" />
        <Button size="lg" variant="secondary" onPress={() => setHasNone(true)}>
          My bot has no webhook
        </Button>
      </Next>
    </GroupedForm>
  );
};

/** After its first question. */
const Connected = ({
  source,
  takesWebhook,
}: {
  source: SourceListItem;
  takesWebhook: boolean | null;
}) => {
  const router = useRouter();
  const works = webhookWorks(source);
  return (
    <GroupedScreen>
      <Next>
        <View className="items-start gap-4">
          <SourceTile source={source} size="lg" />
          <View className="gap-1">
            <Text
              accessibilityRole="header"
              className="text-foreground text-2xl font-semibold"
            >
              {source.name} is connected
            </Text>
            <Text className="text-muted text-base font-normal">
              Its test question is in your inbox.{" "}
              {works
                ? "Your answer reaches it at once."
                : "Your answer waits there until your bot checks for it."}
            </Text>
          </View>
          <Button
            onPress={() => {
              goToPlace({ view: "needs", sourceId: source.id });
              router.dismissTo("/sources");
              router.navigate("/");
            }}
          >
            Answer it
          </Button>
        </View>
        {works ? null : (
          <Group
            footer={
              takesWebhook === null
                ? "Your bot didn't say how your answers reach it."
                : "If a webhook can start a routine of your bot, each answer reaches it at once."
            }
          >
            <GroupRow
              title={
                takesWebhook === null
                  ? "Set up a webhook"
                  : "Set up a webhook anyway"
              }
              accessory="chevron"
              onPress={() =>
                router.navigate({
                  pathname: "/sources/[sourceId]/answers",
                  params: { sourceId: source.id },
                })
              }
            />
          </Group>
        )}
      </Next>
    </GroupedScreen>
  );
};

/** From the message to the bot's first question. `pick` is the source it joins. */
export const ConnectFlow = ({
  pick,
  onAddress,
}: {
  pick?: string;
  onAddress: () => void;
}) => {
  const connection = useConnection();
  const { step } = connection;
  const news = connectionNews(connection);
  useEffect(() => {
    if (news) {
      AccessibilityInfo.announceForAccessibility(news);
    }
  }, [news]);
  useEffect(() => {
    if (step === "connected") {
      haptics.succeed();
    }
  }, [step]);

  switch (connection.step) {
    case "webhook": {
      return (
        <>
          <Stack.Screen options={{ title: "One last step" }} />
          <WebhookStep key={connection.source.id} source={connection.source} />
        </>
      );
    }
    case "connected": {
      return (
        <>
          {/* The page writes it itself. */}
          <Stack.Screen options={{ title: "" }} />
          <Connected
            source={connection.source}
            takesWebhook={connection.takesWebhook}
          />
        </>
      );
    }
    default: {
      return (
        <ConnectByMessage
          pick={pick}
          isAllowed={step === "finish"}
          onAddress={onAddress}
        />
      );
    }
  }
};
