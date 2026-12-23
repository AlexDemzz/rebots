import ArrowOutward from "@expo/material-symbols/arrow_outward.xml";
import Close from "@expo/material-symbols/close.xml";
import Snooze from "@expo/material-symbols/snooze.xml";
import { wakeLabel } from "@rebots/client/format";
import { snoozeOptions } from "@rebots/client/snooze";
import type { ItemDetailData } from "@rebots/client/types";
import { Stack } from "expo-router";

import { useNow } from "@/lib/use-now";

const isIos = process.env.EXPO_OS === "ios";

/** What can be done with an item besides answering it, at the end of its bar. */
export const ItemToolbar = ({
  item,
  isAnswerable,
  onOpen,
  onSnooze,
  onPickTime,
  onDismiss,
}: {
  item: Pick<ItemDetailData, "status" | "expiresAt"> & {
    source: Pick<ItemDetailData["source"], "name">;
  };
  isAnswerable: boolean;
  /** Missing when the bot gave no page. */
  onOpen: (() => void) | undefined;
  onSnooze: (until: Date | null) => void;
  onPickTime: () => void;
  /** Missing until the version that is dismissed is known. */
  onDismiss: (() => void) | undefined;
}) => {
  const now = new Date(useNow(60_000));
  const { presets, latest } = snoozeOptions(item.expiresAt, now);
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button
        accessibilityLabel={`Open in ${item.source.name}`}
        icon={isIos ? "arrow.up.right" : ArrowOutward}
        hidden={!onOpen}
        onPress={onOpen}
      />
      {isIos ? (
        <Stack.Toolbar.Menu
          accessibilityLabel="Snooze"
          icon="moon.zzz"
          hidden={!isAnswerable}
        >
          {presets.map(({ label, at }) => (
            <Stack.Toolbar.MenuAction
              key={label}
              subtitle={wakeLabel(at, now)}
              onPress={() => onSnooze(at)}
            >
              {label}
            </Stack.Toolbar.MenuAction>
          ))}
          <Stack.Toolbar.MenuAction
            hidden={!latest}
            subtitle={latest ? wakeLabel(latest, now) : undefined}
            onPress={() => {
              if (latest) {
                onSnooze(latest);
              }
            }}
          >
            Before the deadline
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction disabled hidden={latest !== null}>
            Too close to its deadline
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            hidden={latest === null}
            onPress={onPickTime}
          >
            Pick a time…
          </Stack.Toolbar.MenuAction>
          <Stack.Toolbar.MenuAction
            hidden={item.status !== "snoozed"}
            onPress={() => onSnooze(null)}
          >
            Unsnooze now
          </Stack.Toolbar.MenuAction>
        </Stack.Toolbar.Menu>
      ) : (
        // Android's menu drops the times of its rows. The sheet shows them.
        <Stack.Toolbar.Button
          accessibilityLabel="Snooze"
          icon={Snooze}
          hidden={!isAnswerable}
          onPress={onPickTime}
        />
      )}
      <Stack.Toolbar.Button
        accessibilityLabel="Dismiss"
        icon={isIos ? "xmark" : Close}
        hidden={!isAnswerable}
        disabled={!onDismiss}
        onPress={onDismiss}
      />
    </Stack.Toolbar>
  );
};
