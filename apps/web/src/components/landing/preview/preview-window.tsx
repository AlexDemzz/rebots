import { Button } from "@rebots/ui/components/button";
import { Card } from "@rebots/ui/components/card";
import { Kbd } from "@rebots/ui/components/kbd";
import { cn } from "@rebots/ui/lib/utils";
import { ArrowLeftIcon } from "lucide-react";
import type { ComponentProps, ReactNode, Ref } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { ItemDetail } from "@/components/inbox/item-detail";
import type { ItemDetailData } from "@/components/inbox/item-detail";
import { ItemRow } from "@/components/inbox/item-row";
import type { Triage } from "@/components/inbox/triage";
import { canMarkDone } from "@/components/inbox/use-inbox-hotkeys";
import { WaitingCount } from "@/components/waiting-count";

import type { PreviewState } from "./triage-machine";

// The app's 13rem plot would push the answer buttons out of a window this short, and
// further still where the detail has the window to itself.
const COMPACT_PLOT = "[--plot-height:8rem] @2xl:[--plot-height:10rem]";

const SCROLLER =
  "min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]";

// A touch screen has no keys to press, so the app's key caps would only be noise there.
const NO_KEY_CAPS = "pointer-coarse:**:data-[slot=kbd]:hidden";

const KEYS_ID = "preview-keys";

// The inbox's own shortcuts, from components/inbox/use-inbox-hotkeys.ts, listed only when
// they do something on the open ask. With nothing left to answer, the only one that still
// does something takes the last answer back.
const keysFor = (item: ItemDetailData | undefined, waiting: number) => {
  if (!item) {
    return waiting > 0
      ? [
          { keys: ["J", "K"], does: "next, previous" },
          { keys: ["Z"], does: "undo" },
        ]
      : [{ keys: ["Z"], does: "undo" }];
  }
  const actions = item.actions.length;
  return [
    { keys: ["J", "K"], does: "next, previous" },
    actions > 1
      ? { keys: ["1", String(actions)], joiner: "to", does: "answer" }
      : null,
    actions === 1 ? { keys: ["1"], does: "answer" } : null,
    item.allowText ? { keys: ["R"], does: "reply" } : null,
    { keys: ["H"], does: "snooze" },
    { keys: ["D"], does: "dismiss" },
    canMarkDone(item) ? { keys: ["E"], does: "done" } : null,
    { keys: ["Z"], does: "undo" },
  ].filter((entry) => entry !== null);
};

const KeyHints = ({
  item,
  waiting,
}: {
  item: ItemDetailData | undefined;
  waiting: number;
}) => (
  <div className="bg-sidebar text-muted-foreground flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t px-4 py-2 text-xs pointer-coarse:hidden">
    <p className="me-auto">
      <span className="group-focus-within/preview:hidden">
        Click the inbox to use its keys
      </span>
      <span className="text-foreground hidden font-medium group-focus-within/preview:inline">
        Keys are on
      </span>
    </p>
    {/* Described to assistive tech at every width, drawn only where there is room. */}
    <ul
      id={KEYS_ID}
      className="sr-only flex-wrap gap-x-4 gap-y-1.5 @2xl:not-sr-only @2xl:flex"
    >
      {keysFor(item, waiting).map((entry) => (
        <li key={entry.does} className="flex items-center gap-1.5">
          <Kbd>{entry.keys[0]}</Kbd>
          {"joiner" in entry ? <span>{entry.joiner}</span> : null}
          {entry.keys[1] ? <Kbd>{entry.keys[1]}</Kbd> : null}
          <span>{entry.does}</span>
        </li>
      ))}
    </ul>
  </div>
);

const Position = ({ state }: { state: PreviewState }) => {
  const index = state.items.findIndex((item) => item.id === state.selectedId);
  return index === -1 ? null : (
    <span className="text-muted-foreground ms-auto text-xs tabular-nums">
      {index + 1} / {state.items.length}
    </span>
  );
};

const Panes = ({
  state,
  triage,
  onOpen,
  replyRef,
  snoozeOpen,
  onSnoozeOpenChange,
}: Omit<PreviewWindowProps, "empty">) => {
  const selected = state.items.find((item) => item.id === state.selectedId);
  const hasSelection = selected ? true : undefined;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] @2xl:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
      <section
        aria-label="Needs you"
        data-has-selection={hasSelection}
        className="flex min-h-0 min-w-0 flex-col data-has-selection:hidden @2xl:border-e @2xl:data-has-selection:flex"
      >
        <header className="flex min-h-11 flex-none items-center gap-2 border-b px-4">
          <h3 className="font-heading text-base font-medium">Needs you</h3>
          <Position state={state} />
        </header>
        <ul className={SCROLLER}>
          {state.items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              selected={item.id === state.selectedId}
              render={(props) => (
                <button
                  {...props}
                  type="button"
                  className={cn(props.className, "cursor-pointer")}
                  onClick={() => onOpen(item.id)}
                />
              )}
            />
          ))}
        </ul>
      </section>

      <section
        aria-label="Item"
        data-has-selection={hasSelection}
        className="hidden min-h-0 min-w-0 flex-col data-has-selection:flex @2xl:flex"
      >
        {selected ? (
          <>
            <div className="flex flex-none items-center border-b py-1.5 ps-2 pe-4 @2xl:hidden">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onOpen(undefined)}
              >
                <ArrowLeftIcon data-icon="inline-start" />
                Needs you
              </Button>
              <Position state={state} />
            </div>
            {/* Keyed so each ask opens scrolled to its top. */}
            <div key={selected.id} className={SCROLLER}>
              <ItemDetail
                item={selected}
                triage={triage}
                replyRef={replyRef}
                snoozeOpen={snoozeOpen}
                onSnoozeOpenChange={onSnoozeOpenChange}
                titleAs="h3"
                className="px-4 py-4 @2xl:px-6 @2xl:py-5"
              />
            </div>
          </>
        ) : (
          <p className="text-muted-foreground px-6 py-5 text-xs">
            <span className="pointer-coarse:hidden">
              Press <Kbd>J</Kbd> to open the first item.
            </span>
            <span className="hidden pointer-coarse:inline">
              Pick an ask from the list.
            </span>
          </p>
        )}
      </section>
    </div>
  );
};

export interface PreviewWindowProps {
  state: PreviewState;
  triage: Triage;
  onOpen: (id: string | undefined) => void;
  replyRef: Ref<HTMLTextAreaElement>;
  snoozeOpen: boolean;
  onSnoozeOpenChange: (open: boolean) => void;
  /** What the window shows once nothing needs the owner. */
  empty: ReactNode;
}

/**
 * The sample inbox as a window: the app's own list rows and detail pane on local state.
 * The server draws it still, and the live preview draws the same thing with its handlers.
 */
export const PreviewWindow = ({
  state,
  triage,
  onOpen,
  replyRef,
  snoozeOpen,
  onSnoozeOpenChange,
  empty,
  ...region
}: PreviewWindowProps & Omit<ComponentProps<"section">, "children">) => {
  const waiting = state.items.length;

  return (
    <section
      aria-label="Sample Re:bots inbox"
      aria-describedby={KEYS_ID}
      tabIndex={0}
      // The padding is the hard shadow's room, so the focus ring clears it on every side.
      className="group/preview outline-ink @container rounded-xl pe-1 pb-1 outline-offset-4 focus-visible:outline-2"
      {...region}
    >
      {/* One height at every width, like an app window: the panes scroll inside it, so
          opening or answering an ask never moves the page under it. PREVIEW_HEIGHT follows. */}
      <Card variant="hard" size="flush" className="h-[35rem] overflow-clip">
        <div
          className={cn(
            "docked-actions flex min-h-0 flex-1 flex-col",
            COMPACT_PLOT,
            NO_KEY_CAPS
          )}
        >
          <div className="bg-sidebar flex min-h-11 flex-none items-center gap-2.5 border-b px-4">
            <Wordmark className="text-lg" />
            {waiting ? (
              <WaitingCount>
                {waiting}
                <span className="sr-only"> waiting on you</span>
              </WaitingCount>
            ) : null}
            <p className="text-muted-foreground ms-auto text-xs">
              Sample asks. Nothing is sent.
            </p>
          </div>
          {waiting ? (
            <Panes
              state={state}
              triage={triage}
              onOpen={onOpen}
              replyRef={replyRef}
              snoozeOpen={snoozeOpen}
              onSnoozeOpenChange={onSnoozeOpenChange}
            />
          ) : (
            empty
          )}
          <KeyHints
            item={state.items.find((item) => item.id === state.selectedId)}
            waiting={waiting}
          />
        </div>
      </Card>
    </section>
  );
};
