import { Button } from "@rebots/ui/components/button";
import { Card } from "@rebots/ui/components/card";
import { Kbd } from "@rebots/ui/components/kbd";
import { cn } from "@rebots/ui/lib/utils";
import { ArrowLeftIcon, MenuIcon } from "lucide-react";
import { useState } from "react";
import type { ComponentProps, ReactNode, Ref } from "react";

import { ItemBar } from "@/components/inbox/item-bar";
import { ItemDetail } from "@/components/inbox/item-detail";
import { ItemRow } from "@/components/inbox/item-row";
import type { Triage } from "@/components/inbox/triage";
import { ViewTabs } from "@/components/inbox/view-tabs";

import { PreviewSidebar, PreviewSidebarToggle } from "./preview-sidebar";
import { countsOf } from "./triage-machine";
import type { PreviewState } from "./triage-machine";

// The app's 13rem plot would push the answer buttons out of a window this short, and
// further still where the detail has the window to itself.
const COMPACT_PLOT = "[--plot-height:8rem] @2xl:[--plot-height:10rem]";

const SCROLLER =
  "min-h-0 flex-1 overflow-y-auto overscroll-contain [--scroll-fade-reveal:2rem] [--scroll-fade-size:2rem] [scrollbar-width:thin]";

// The app's sheet, lying on the sidebar's tone.
const SHEET =
  "bg-card min-h-0 flex-1 overflow-clip @4xl:my-2 @4xl:me-2 @4xl:rounded-4xl";

// A touch screen has no keys to press, so the app's key caps would only be noise there.
const NO_KEY_CAPS = "pointer-coarse:**:data-[slot=kbd]:hidden";

const Panes = ({
  state,
  triage,
  onOpen,
  onStep,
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
    <div
      className={cn(
        SHEET,
        "grid grid-cols-1 grid-rows-[minmax(0,1fr)] @2xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] @4xl:grid-cols-[minmax(0,20.5rem)_minmax(0,1fr)]",
        showSidebar && "@4xl:ms-2"
      )}
    >
      <section
        aria-label="Needs you"
        data-has-selection={hasSelection}
        className="@2xl:border-hairline flex min-h-0 min-w-0 flex-col data-has-selection:hidden @2xl:border-e @2xl:data-has-selection:flex"
      >
        <h3 className="sr-only">Needs you</h3>
        <div className="flex h-12 flex-none items-center gap-1 px-2">
          {showSidebar}
          {/* What stands for the sidebar where there is no room for it. */}
          <span
            aria-hidden
            className="grid size-7 place-items-center @4xl/window:hidden"
          >
            <MenuIcon className="size-4" />
          </span>
          {/* Sample asks have no other views to open. */}
          <div aria-hidden className="pointer-events-none min-w-0 flex-1">
            <ViewTabs
              current="needs"
              counts={countsOf(state)}
              renderTab={() => <span />}
            />
          </div>
        </div>
        <ul
          className={cn(
            SCROLLER,
            "scroll-fade-y flex flex-col gap-px px-2 pb-4"
          )}
        >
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
            <ItemBar
              item={selected}
              triage={triage}
              position={{
                index: state.items.indexOf(selected),
                total: state.items.length,
                step: onStep,
              }}
              snoozeOpen={snoozeOpen}
              onSnoozeOpenChange={onSnoozeOpenChange}
              leading={
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label="Back to Needs you"
                  className="-ms-2 @2xl/window:hidden"
                  onClick={() => onOpen(undefined)}
                >
                  <ArrowLeftIcon />
                </Button>
              }
            />
            {/* Keyed so each ask opens scrolled to its top. */}
            <div
              key={selected.id}
              // Not at the bottom, where the answers are docked.
              className={cn(SCROLLER, "scroll-fade-t")}
            >
              <ItemDetail
                item={selected}
                triage={triage}
                replyRef={replyRef}
                titleAs="h3"
                className="pb-5"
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
  onStep: (offset: number) => void;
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
  onStep,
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
      className="outline-ink @container/window rounded-xl pe-1 pb-1 outline-offset-4 focus-visible:outline-2"
      {...region}
    >
      {/* One height at every width, like an app window: the panes scroll inside it, so
          opening or answering an ask never moves the page under it. PREVIEW_HEIGHT follows. */}
      <Card variant="hard" size="flush" className="h-[35rem] overflow-clip">
        <div
          className={cn(
            "docked-actions bg-sidebar flex min-h-0 flex-1 flex-col @4xl:flex-row",
            COMPACT_PLOT,
            NO_KEY_CAPS
          )}
        >
          {/* As in the app: a sidebar where there is room for one.
              With nothing left to answer there is no bar to bring it back from, so it stays. */}
          {sidebarOpen || !waiting ? (
            <PreviewSidebar state={state} onToggle={toggleSidebar} />
          ) : null}
          {waiting ? (
            <Panes
              state={state}
              triage={triage}
              onOpen={onOpen}
              onStep={onStep}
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
            <div className={cn(SHEET, "flex flex-col")}>{empty}</div>
          )}
        </div>
      </Card>
    </section>
  );
};
