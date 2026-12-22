import { Button } from "@rebots/ui/components/button";
import { Card } from "@rebots/ui/components/card";
import { Kbd } from "@rebots/ui/components/kbd";
import { cn } from "@rebots/ui/lib/utils";
import { ArrowLeftIcon } from "lucide-react";
import { useState } from "react";
import type { ComponentProps, ReactNode, Ref } from "react";

import { Wordmark } from "@/components/brand/wordmark";
import { ItemDetail } from "@/components/inbox/item-detail";
import { ItemRow } from "@/components/inbox/item-row";
import type { Triage } from "@/components/inbox/triage";
import { WaitingCount } from "@/components/waiting-count";

import { PreviewSidebar, PreviewSidebarToggle } from "./preview-sidebar";
import type { PreviewState } from "./triage-machine";

// The app's 13rem plot would push the answer buttons out of a window this short, and
// further still where the detail has the window to itself.
const COMPACT_PLOT = "[--plot-height:8rem] @2xl:[--plot-height:10rem]";

const SCROLLER =
  "min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]";

// A touch screen has no keys to press, so the app's key caps would only be noise there.
const NO_KEY_CAPS = "pointer-coarse:**:data-[slot=kbd]:hidden";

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
  showSidebar,
}: Omit<PreviewWindowProps, "empty"> & {
  /** The button that brings the sidebar back, while it is hidden. */
  showSidebar: ReactNode;
}) => {
  const selected = state.items.find((item) => item.id === state.selectedId);
  const hasSelection = selected ? true : undefined;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] @2xl:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] @4xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
      <section
        aria-label="Needs you"
        data-has-selection={hasSelection}
        className="flex min-h-0 min-w-0 flex-col data-has-selection:hidden @2xl:border-e @2xl:data-has-selection:flex"
      >
        <header className="flex min-h-11 flex-none items-center gap-2 border-b px-4">
          {showSidebar}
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
                className="max-w-none px-4 py-4 @2xl:px-6 @2xl:py-5"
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
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const toggleSidebar = () => setSidebarOpen((open) => !open);

  return (
    <section
      aria-label="Sample Re:bots inbox"
      tabIndex={0}
      // The padding is the hard shadow's room, so the focus ring clears it on every side.
      className="outline-ink @container rounded-xl pe-1 pb-1 outline-offset-4 focus-visible:outline-2"
      {...region}
    >
      {/* One height at every width, like an app window: the panes scroll inside it, so
          opening or answering an ask never moves the page under it. PREVIEW_HEIGHT follows. */}
      <Card variant="hard" size="flush" className="h-[35rem] overflow-clip">
        <div
          className={cn(
            "docked-actions flex min-h-0 flex-1 flex-col @4xl:flex-row",
            COMPACT_PLOT,
            NO_KEY_CAPS
          )}
        >
          {/* As in the app: a sidebar where there is room for one, a top bar where there isn't.
              With nothing left to answer there is no bar to bring it back from, so it stays. */}
          {sidebarOpen || !waiting ? (
            <PreviewSidebar state={state} onToggle={toggleSidebar} />
          ) : null}
          <div className="bg-sidebar flex min-h-11 flex-none items-center gap-2.5 border-b px-4 @4xl:hidden">
            <Wordmark className="text-xl" />
            {waiting ? (
              <WaitingCount>
                {waiting}
                <span className="sr-only"> waiting on you</span>
              </WaitingCount>
            ) : null}
          </div>
          {waiting ? (
            <Panes
              state={state}
              triage={triage}
              onOpen={onOpen}
              replyRef={replyRef}
              snoozeOpen={snoozeOpen}
              onSnoozeOpenChange={onSnoozeOpenChange}
              showSidebar={
                sidebarOpen ? null : (
                  <div className="-ms-1.5 hidden @4xl:block">
                    <PreviewSidebarToggle onToggle={toggleSidebar} />
                  </div>
                )
              }
            />
          ) : (
            empty
          )}
        </div>
      </Card>
    </section>
  );
};
