import { Button } from "@rebots/ui/components/button";
import { RotateCcwIcon } from "lucide-react";
import { useEffect, useReducer, useRef, useState } from "react";
import type { ReactNode } from "react";

import { markAdvanced } from "@/components/inbox/triage";
import type { Triage, TriageTarget } from "@/components/inbox/triage";
import { useInboxHotkeys } from "@/components/inbox/use-inbox-hotkeys";
import { wakeLabel } from "@/lib/format";
import { toast } from "@/lib/toast";

import { LiquidRelease } from "./liquid-release";
import { PreviewWindow } from "./preview-window";
import { sampleItems } from "./sample-items";
import {
  UNDO_WINDOW_MS,
  answerOf,
  initialState,
  reduce,
  undoable,
} from "./triage-machine";
import type { PreviewEvent } from "./triage-machine";

// One slot: a new answer replaces the last one's toast, so no queued toast offers an undo
// whose window has passed.
const ANSWER_TOAST = "preview-answer";
const TOO_LATE = "Too late to undo: the answer has left";

const settled = () => Promise.resolve();

const AllAnswered = ({
  snoozed,
  onReplay,
  action,
}: {
  snoozed: number;
  onReplay: () => void;
  action: ReactNode;
}) => (
  <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 overflow-y-auto px-6 py-8 text-center">
    <LiquidRelease play className="h-24 w-auto flex-none" />
    <div className="flex flex-col gap-2">
      <h3 className="font-heading text-3xl font-semibold tracking-tight">
        Inbox zero.
      </h3>
      <p className="text-muted-foreground max-w-[38ch] text-sm/relaxed text-balance">
        Nothing needs you, and every bot knows what to do next.
        {snoozed ? " The asks you snoozed come back on their own." : null}
      </p>
    </div>
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-4">
      {action}
      <Button variant="brand-outline" size="xl" onClick={onReplay}>
        <RotateCcwIcon data-icon="inline-start" aria-hidden />
        Answer them again
      </Button>
    </div>
  </div>
);

/** The sample inbox, answering for real on local state: nothing leaves the page. */
export const InboxPreviewLive = ({
  emptyAction,
  takeFocus,
}: {
  /** The call to action offered once everything is answered. */
  emptyAction: ReactNode;
  /** Focus the inbox as it appears, because the still it replaces had the focus. */
  takeFocus: boolean;
}) => {
  const [state, dispatch] = useReducer(reduce, undefined, () =>
    initialState(sampleItems(new Date()))
  );
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const regionRef = useRef<HTMLElement>(null);
  const replyRef = useRef<HTMLTextAreaElement>(null);
  // Answering removes the control that had the focus, and with it the keys.
  const keepFocus = useRef(takeFocus);
  const shown = useRef(state.selectedId);

  const run = (event: PreviewEvent) => {
    keepFocus.current =
      snoozeOpen ||
      Boolean(regionRef.current?.contains(document.activeElement));
    dispatch(event);
  };

  useEffect(() => {
    const region = regionRef.current;
    if (!region) {
      return;
    }
    // A control in a pane that just got hidden still counts as focused until the next paint.
    const active = document.activeElement;
    const held = region.contains(active) && active?.getClientRects().length;
    if (keepFocus.current && !held) {
      region.focus({ preventScroll: true });
    }
    keepFocus.current = false;

    if (shown.current !== state.selectedId) {
      shown.current = state.selectedId;
      const title = region.querySelector("#item-title");
      if (title && title.getBoundingClientRect().top < 0) {
        region.scrollIntoView({ block: "start" });
      }
    }
  }, [state]);

  const answer: Triage["answer"] = (target, action, text) => {
    const item = state.items.find((entry) => entry.id === target.id);
    const given = item && answerOf(item, action, text);
    if (!given) {
      return settled();
    }
    if (state.selectedId === target.id) {
      markAdvanced();
    }
    const now = Date.now();
    run({ type: "answer", id: target.id, action, text, now });
    toast.success(`${given.actionLabel ?? "Reply"} · ${target.bot}`, {
      id: ANSWER_TOAST,
      description: `Your real inbox sends this to ${target.sourceName} in 8 seconds.`,
      duration: UNDO_WINDOW_MS,
      action: {
        label: "Undo",
        onAction: () => {
          const clickedAt = Date.now();
          if (clickedAt >= now + UNDO_WINDOW_MS) {
            toast.error(TOO_LATE);
            return;
          }
          dispatch({ type: "undo", id: target.id, now: clickedAt });
        },
      },
    });
    return settled();
  };

  const undoLast = () => {
    const now = Date.now();
    const last = undoable(state, now);
    if (last) {
      toast.dismiss(ANSWER_TOAST);
    } else if (state.answered.length > 0) {
      toast.error(TOO_LATE);
    }
    run({ type: "undo", now });
  };

  const triage: Triage = {
    answer,
    dismiss: (target: TriageTarget) => answer(target, "dismissed", null),
    markDone: (target: TriageTarget) =>
      answer(
        target,
        target.kind === "approval" ? "handled_elsewhere" : "done",
        null
      ),
    snooze: (target, until) => {
      run({ type: "snooze", id: target.id, until, now: Date.now() });
      if (until) {
        toast.info(`Snoozed until ${wakeLabel(until)}`);
      }
      return settled();
    },
    // An answered ask leaves the preview, so there is nothing to close or deliver again.
    close: settled,
    retry: settled,
    undo: (id) => run({ type: "undo", id, now: Date.now() }),
    undoLast,
    // Opening an ask marks it read in the same step.
    markSeen: settled,
    busy: false,
  };

  const selected = state.items.find((item) => item.id === state.selectedId);

  useInboxHotkeys({
    current: selected,
    triage,
    step: (offset) => run({ type: "step", offset, now: Date.now() }),
    hasSelection: Boolean(selected),
    close: () => run({ type: "select", id: undefined, now: Date.now() }),
    replyRef,
    openSnooze: () => setSnoozeOpen(true),
    paused: false,
    target: regionRef,
    withoutArrows: true,
  });

  return (
    <PreviewWindow
      ref={regionRef}
      state={state}
      triage={triage}
      onOpen={(id) => run({ type: "select", id, now: Date.now() })}
      replyRef={replyRef}
      snoozeOpen={snoozeOpen}
      onSnoozeOpenChange={setSnoozeOpen}
      empty={
        <AllAnswered
          snoozed={state.snoozed}
          action={emptyAction}
          onReplay={() =>
            run({ type: "replay", items: sampleItems(new Date()) })
          }
        />
      }
      // In the capture phase: the reply field keeps its Escape to itself as it blurs,
      // and the keys must stay alive after it.
      onKeyDownCapture={(event) => {
        if (
          event.key === "Escape" &&
          event.target instanceof HTMLTextAreaElement
        ) {
          regionRef.current?.focus({ preventScroll: true });
        }
      }}
    />
  );
};
