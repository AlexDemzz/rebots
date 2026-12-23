import type { Triage } from "@rebots/client/triage";
import { memo, useEffect, useRef } from "react";
import type { Ref } from "react";

import { ChartBlock } from "@/components/inbox/blocks/chart-block";
import { ChartRenderer } from "@/components/inbox/blocks/chart-renderer";
import { PreviewWindow } from "@/components/landing/preview/preview-window";
import { sampleItems } from "@/components/landing/preview/sample-items";
import type { PreviewItem } from "@/components/landing/preview/sample-items";
import {
  initialState,
  reduce,
} from "@/components/landing/preview/triage-machine";
import type { PreviewState } from "@/components/landing/preview/triage-machine";

import cues, { SWEEP } from "./cues";
import { progress } from "./motion";

const settled = () => Promise.resolve();

const INERT: Triage = {
  answer: settled,
  dismiss: settled,
  markDone: settled,
  snooze: settled,
  close: settled,
  retry: settled,
  undo: settled,
  undoLast: settled,
  markSeen: settled,
  busy: false,
};

const CHART = { Chart: ChartBlock };
export const REPLY = "Yes, but keep the old pricing title.";
const PRESS_SHOWS = 0.12;

const samples = new Map(
  sampleItems(new Date(Date.now())).map((item) => [item.id, item])
);

const sample = (id: string, change: Partial<PreviewItem> = {}) => {
  const item = samples.get(id);
  if (!item) {
    throw new Error(`No sample question called ${id}`);
  }
  return { ...item, ...change };
};

const openClaw = {
  id: "OpenClaw",
  name: "OpenClaw",
  logo: "openclaw",
} as const;

// The landing's sample questions, and two more in between for the run of quick answers.
const ITEMS: PreviewItem[] = [
  sample("refund"),
  sample("x-ads"),
  sample("refund", {
    id: "merge",
    bot: "dev",
    kind: "approval",
    title: "Merge the login fix?",
    body: "All 214 tests pass. It closes the bug eight customers wrote about this week.",
    blocks: [
      {
        type: "stats",
        items: [
          { value: "214", label: "Tests passed", tone: "good" },
          { value: "3", label: "Files changed" },
          { value: "8", label: "Customers waiting", tone: "bad" },
        ],
      },
    ],
    actions: [
      { id: "merge", label: "Merge it", style: "primary" },
      { id: "wait", label: "Wait for my review" },
    ],
    source: openClaw,
    sourceName: openClaw.name,
    sourceLogo: openClaw.logo,
  }),
  sample("order-form", {
    id: "kickoff",
    kind: "approval",
    title: "Send Northwind the kickoff email?",
    body: "They signed this morning. The email is drafted and offers three times for the onboarding call.",
    blocks: [],
    actions: [
      { id: "send", label: "Send it", style: "primary" },
      { id: "edit", label: "Let me edit it first" },
    ],
    seenAt: null,
  }),
  sample("launch"),
  sample("titles"),
];

const ANSWERED_AT = [
  ...cues.demo.answers.map((at) => at + PRESS_SHOWS),
  // The reply leaves once the window is covered.
  SWEEP?.end ?? cues.breath.start,
];

/** The inbox once the first `count` questions are answered. */
const stateAfter = (count: number): PreviewState => {
  let state = initialState(ITEMS);
  for (const item of ITEMS.slice(0, count)) {
    const reply = item.id === "titles";
    state = reduce(state, {
      type: "answer",
      id: item.id,
      action: reply ? null : (item.actions[0]?.id ?? null),
      text: reply ? REPLY : null,
      now: Date.now(),
    });
  }
  return state;
};

const typedAt = (time: number) =>
  REPLY.slice(
    0,
    Math.round(
      REPLY.length * progress(time, cues.demo.typeFrom, cues.demo.typeTo)
    )
  );

// The film draws every frame, but the window only changes with an answer.
const AnsweredWindow = memo(
  ({
    answered,
    replyRef,
  }: {
    answered: number;
    replyRef: Ref<HTMLTextAreaElement>;
  }) => (
    <ChartRenderer value={CHART}>
      <PreviewWindow
        state={stateAfter(answered)}
        triage={INERT}
        onOpen={settled}
        onStep={settled}
        replyRef={replyRef}
        snoozeOpen={false}
        onSnoozeOpenChange={settled}
        empty={null}
      />
    </ChartRenderer>
  )
);
AnsweredWindow.displayName = "AnsweredWindow";

/** The real inbox at `time`: same rows, same answers, replayed from the cues. */
export const Inbox = ({ time }: { time: number }) => {
  const answered = ANSWERED_AT.filter((at) => time >= at).length;
  const typed = typedAt(time);
  const pressed = cues.demo.answers.some(
    (at) => time >= at && time < at + PRESS_SHOWS
  );
  const reply = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const field = reply.current;
    if (!field || field.value === typed) {
      return;
    }
    // The field belongs to the app's form, which only hears a real input event.
    Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value"
    )?.set?.call(field, typed);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }, [typed]);

  return (
    <div data-answered={answered} data-pressed={pressed || undefined}>
      <AnsweredWindow answered={answered} replyRef={reply} />
    </div>
  );
};
