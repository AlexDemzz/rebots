import { tomorrowMorning, wakeLabel } from "@rebots/client/format";
import { snoozeOptions } from "@rebots/client/snooze";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { Button } from "@/components/ui/button";
import { DateTimeField } from "@/components/ui/date-time-field";
import { SheetChrome } from "@/components/ui/sheet-chrome";
import { useTriage } from "@/inbox/use-triage";
import { useItem } from "@/item/use-item";
import { useNow } from "@/lib/use-now";

const MINUTE = 60_000;
const isIos = process.env.EXPO_OS === "ios";
/** A folded iPhone Duo. With the choices and the wheel at once, the sheet would reach the clock at its side. */
const SHORT = 700;

const Preset = ({
  label,
  time,
  onPress,
}: {
  label: string;
  time?: string;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    onPress={onPress}
    className="active:bg-pressed border-hairline min-h-13 flex-row flex-wrap items-center justify-between gap-x-3 border-t px-4 py-3"
  >
    <Text className="text-foreground text-base font-normal">{label}</Text>
    {time ? (
      <Text className="text-muted text-base font-normal tabular-nums">
        {time}
      </Text>
    ) : null}
  </Pressable>
);

/** When a snoozed ask comes back. Opened over an item, the list or the pile of cards. */
const SnoozeScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { known } = useItem(id);
  const now = new Date(useNow(MINUTE));
  const [picked, setPicked] = useState<Date>();
  const isShort = useWindowDimensions().height < SHORT && isIos;
  const [isPicking, setIsPicking] = useState(false);
  const [height, setHeight] = useState({ page: 0, content: 0 });
  const triage = useTriage({
    reopen: (itemId) =>
      router.push({ pathname: "/item/[id]", params: { id: itemId } }),
  });
  if (!known) {
    return null;
  }

  const { presets, latest } = snoozeOptions(known.expiresAt, now);
  const morning = tomorrowMorning(now);
  const fallback = latest && latest < morning ? latest : morning;
  const custom = picked ?? fallback;
  const isSnoozed = known.status === "snoozed";

  const snooze = (until: Date | null) => {
    // First, so the screen under it can go to the next ask.
    router.back();
    triage.snooze({ id }, until, isSnoozed ? known.snoozedUntil : null);
  };

  return (
    <ScrollView
      alwaysBounceVertical={false}
      // On Android a scroll view keeps every drag, even with nothing to scroll. The sheet needs them.
      nestedScrollEnabled={isIos || height.content > height.page + 1}
      onLayout={({ nativeEvent }) => {
        const { height: page } = nativeEvent.layout;
        setHeight((last) => ({ ...last, page }));
      }}
      onContentSizeChange={(_width, content) =>
        setHeight((last) => ({ ...last, content }))
      }
      contentContainerClassName="android:pb-safe-offset-4 pt-7 pb-4"
    >
      {/* Opaque to its last pixel: the ask would show through the system's glass. */}
      <SheetChrome />
      <Text
        accessibilityRole="header"
        className="text-foreground px-4 pb-3 text-lg font-medium"
      >
        Snooze until
      </Text>
      {isShort && isPicking ? null : (
        <>
          {presets.map(({ label, at }) => (
            <Preset
              key={label}
              label={label}
              time={wakeLabel(at, now)}
              onPress={() => snooze(at)}
            />
          ))}
          {latest ? (
            <Preset
              label="Before the deadline"
              time={wakeLabel(latest, now)}
              onPress={() => snooze(latest)}
            />
          ) : null}
          {isSnoozed ? (
            <Preset label="Unsnooze now" onPress={() => snooze(null)} />
          ) : null}
        </>
      )}
      {latest === null ? (
        <Text className="text-muted border-hairline border-t px-4 py-3 text-base font-normal">
          Too close to its deadline
        </Text>
      ) : null}
      {latest !== null && isShort && !isPicking ? (
        <Preset label="Another time" onPress={() => setIsPicking(true)} />
      ) : null}
      {latest === null || (isShort && !isPicking) ? null : (
        <View className="border-hairline gap-4 border-t px-4 pt-3">
          <DateTimeField
            label="Another time"
            value={custom}
            min={now}
            max={latest}
            onChange={setPicked}
          />
          <Button size="lg" onPress={() => snooze(custom)}>
            {`Snooze until ${wakeLabel(custom, now)}`}
          </Button>
        </View>
      )}
    </ScrollView>
  );
};

export default SnoozeScreen;
