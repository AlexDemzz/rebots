import { latestSnooze } from "@rebots/api/inbox/snooze";
import {
  inOneHour,
  nextMonday,
  shortTime,
  tomorrowMorning,
  wakeLabel,
} from "@rebots/client/format";
import { targetOf } from "@rebots/client/triage";
import type { Triage } from "@rebots/client/triage";
import type { ItemDetailData } from "@rebots/client/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@rebots/ui/components/dropdown-menu";
import {
  Toolbar,
  ToolbarButton,
  ToolbarSeparator,
} from "@rebots/ui/components/toolbar";
import { cn } from "@rebots/ui/lib/utils";
import {
  ArrowUpRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

import { SourceTile } from "@/components/sources/source-tile";
import { useNow } from "@/lib/use-now";

import { SnoozeIcon } from "./snooze-icon";

const SNOOZE_PRESETS = [
  { label: "In an hour", at: inOneHour },
  { label: "Tomorrow morning", at: tomorrowMorning },
  { label: "Monday morning", at: nextMonday },
] as const;

const SnoozeMenu = ({
  item,
  open,
  onOpenChange,
  onSnooze,
}: {
  item: ItemDetailData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSnooze: (until: Date | null) => void;
}) => {
  const now = new Date(useNow(30_000));
  const latest = item.expiresAt && latestSnooze(item.expiresAt, now);
  const presets = SNOOZE_PRESETS.map((preset) => ({
    label: preset.label,
    at: preset.at(now),
  })).filter((preset) => !item.expiresAt || (latest && preset.at < latest));
  const menu = useRef<HTMLDivElement>(null);

  // Opened by its key, the menu saw no press on its trigger and takes no focus on its own.
  useEffect(() => {
    if (open && !menu.current?.contains(document.activeElement)) {
      menu.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    }
  }, [open]);

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger
        render={<ToolbarButton label="Snooze" shortcut="H" />}
      >
        <SnoozeIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        ref={menu}
        align="end"
        className="w-max min-w-60 overscroll-contain"
      >
        <DropdownMenuGroup>
          {presets.map((preset) => (
            <DropdownMenuItem
              key={preset.label}
              onSelect={() => onSnooze(preset.at)}
            >
              <span className="flex-1">{preset.label}</span>
              <span className="text-muted-foreground tabular-nums">
                {wakeLabel(preset.at)}
              </span>
            </DropdownMenuItem>
          ))}
          {latest ? (
            <DropdownMenuItem onSelect={() => onSnooze(latest)}>
              <span className="flex-1">Before the deadline</span>
              <span className="text-muted-foreground tabular-nums">
                {wakeLabel(latest)}
              </span>
            </DropdownMenuItem>
          ) : null}
          {item.expiresAt && !latest ? (
            <DropdownMenuItem disabled>
              Too close to its deadline
            </DropdownMenuItem>
          ) : null}
          {item.status === "snoozed" ? (
            <DropdownMenuItem onSelect={() => onSnooze(null)}>
              Unsnooze now
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/** Where the item sits in its list. */
export interface ItemPosition {
  index: number;
  total: number;
  step: (offset: number) => void;
}

/**
 * Who asks and what can be done besides answering, in one line above the item, from edge to edge.
 * The source is its logo, and its name for whoever can't tell.
 */
export const ItemBar = ({
  item,
  triage,
  position,
  snoozeOpen,
  onSnoozeOpenChange,
  leading,
  className,
}: {
  item: ItemDetailData;
  triage: Triage;
  position?: ItemPosition;
  snoozeOpen: boolean;
  onSnoozeOpenChange: (open: boolean) => void;
  /** The way back to the list, where the item has the pane to itself. */
  leading?: ReactNode;
  className?: string;
}) => {
  const answerable = item.status === "open" || item.status === "snoozed";
  return (
    <header className={cn("@container w-full", className)}>
      <div className="flex h-12 items-center gap-2.5 px-6">
        {leading}
        <SourceTile source={item.source} size="sm" title={item.source.name} />
        <p className="me-auto flex min-w-0 items-baseline gap-2 text-sm">
          <span className="truncate font-medium">{item.bot}</span>
          <span className="sr-only">via {item.source.name}</span>
          <time
            dateTime={item.createdAt.toISOString()}
            className="text-muted-foreground flex-none text-xs tabular-nums @max-[24rem]:hidden"
          >
            {shortTime(item.createdAt)}
          </time>
        </p>
        {item.openUrl || answerable || position ? (
          <Toolbar aria-label="Item">
            {item.openUrl ? (
              <ToolbarButton
                label={`Open ${new URL(item.openUrl).host}`}
                shortcut="O"
                size="sm"
                render={
                  <a
                    href={item.openUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${new URL(item.openUrl).host}`}
                  />
                }
              >
                <span className="@max-md:hidden">Open</span>
                <ArrowUpRightIcon data-icon="inline-end" />
              </ToolbarButton>
            ) : null}
            {answerable ? (
              <>
                {item.openUrl ? <ToolbarSeparator /> : null}
                <SnoozeMenu
                  item={item}
                  open={snoozeOpen}
                  onOpenChange={onSnoozeOpenChange}
                  onSnooze={(until) => triage.snooze(targetOf(item), until)}
                />
                <ToolbarButton
                  // A new button for each item: held Enter must not dismiss the next one.
                  key={item.id}
                  label="Dismiss"
                  shortcut="D"
                  disabled={triage.busy}
                  onClick={() => triage.dismiss(targetOf(item))}
                >
                  <XIcon />
                </ToolbarButton>
              </>
            ) : null}
            {position ? (
              <div className="flex items-center @max-[20rem]:hidden">
                {item.openUrl || answerable ? <ToolbarSeparator /> : null}
                <ToolbarButton
                  label="Previous item"
                  shortcut="K"
                  disabled={position.index === 0}
                  onClick={() => position.step(-1)}
                >
                  <ChevronUpIcon />
                </ToolbarButton>
                <ToolbarButton
                  label="Next item"
                  shortcut="J"
                  disabled={position.index === position.total - 1}
                  onClick={() => position.step(1)}
                >
                  <ChevronDownIcon />
                </ToolbarButton>
              </div>
            ) : null}
          </Toolbar>
        ) : null}
      </div>
    </header>
  );
};
