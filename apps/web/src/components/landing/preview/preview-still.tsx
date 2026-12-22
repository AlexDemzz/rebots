import { ChartRenderer } from "@/components/inbox/blocks/chart-renderer";
import type { Triage } from "@/components/inbox/triage";

import { ChartPoster } from "./chart-poster";
import { PreviewWindow } from "./preview-window";
import { sampleItems } from "./sample-items";
import { initialState } from "./triage-machine";

const settled = () => Promise.resolve();

const POSTER = { Chart: ChartPoster };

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

/** The sample inbox as the server draws it: the first ask open, nothing wired. */
export const PreviewStill = ({ now }: { now: number }) => (
  <ChartRenderer value={POSTER}>
    <PreviewWindow
      state={initialState(sampleItems(new Date(now)))}
      triage={INERT}
      onOpen={settled}
      onStep={settled}
      replyRef={null}
      snoozeOpen={false}
      onSnoozeOpenChange={settled}
      empty={null}
    />
  </ChartRenderer>
);
