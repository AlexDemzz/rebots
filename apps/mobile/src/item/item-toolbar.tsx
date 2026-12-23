import { wakeLabel } from "@rebots/client/format";
import { snoozeOptions } from "@rebots/client/snooze";
import { Stack } from "expo-router";

import { useNow } from "@/lib/use-now";

import type { ItemTools } from "./use-item-tools";

/** What can be done with an item besides answering it, at the end of its bar. */
export const ItemToolbar = ({
  item,
  isAnswerable,
  onOpen,
  onSnooze,
  onPickTime,
  onDismiss,
}: ItemTools) => {
  const now = new Date(useNow(60_000));
  const { presets, latest } = snoozeOptions(item.expiresAt, now);
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button
        accessibilityLabel={`Open in ${item.source.name}`}
        icon="arrow.up.right"
        hidden={!onOpen}
        onPress={onOpen}
      />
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
        <Stack.Toolbar.MenuAction hidden={latest === null} onPress={onPickTime}>
          Pick a time…
        </Stack.Toolbar.MenuAction>
        <Stack.Toolbar.MenuAction
          hidden={item.status !== "snoozed"}
          onPress={() => onSnooze(null)}
        >
          Unsnooze now
        </Stack.Toolbar.MenuAction>
      </Stack.Toolbar.Menu>
      <Stack.Toolbar.Button
        accessibilityLabel="Dismiss"
        icon="xmark"
        hidden={!isAnswerable}
        disabled={!onDismiss}
        onPress={onDismiss}
      />
    </Stack.Toolbar>
  );
};
