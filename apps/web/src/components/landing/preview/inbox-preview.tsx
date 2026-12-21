import {
  Suspense,
  lazy,
  startTransition,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ComponentProps, ComponentType, ReactNode } from "react";

import { ChartRenderer } from "@/components/inbox/blocks/chart-renderer";

import type { InboxPreviewLive } from "./inbox-preview-live";
import { PREVIEW_HEIGHT } from "./preview-size";

// Only the server draws the still. The browser keeps that HTML as it is and never loads
// the code behind it: `import.meta.env.SSR` is false there, so the import is dropped.
const Still = import.meta.env.SSR
  ? lazy(() =>
      import("./preview-still").then((module) => ({
        default: module.PreviewStill,
      }))
    )
  : null;

const INTENT_EVENTS = ["pointerenter", "focusin", "touchstart"] as const;

// The chart comes with the preview: the first ask opens on one, and a late chart would blink.
const loadLive = () =>
  Promise.all([
    import("./inbox-preview-live"),
    import("@/components/inbox/blocks/chart-block"),
  ]);

interface Live {
  Preview: ComponentType<Parameters<typeof InboxPreviewLive>[0]>;
  chart: NonNullable<ComponentProps<typeof ChartRenderer>["value"]>;
  takeFocus: boolean;
}

/**
 * The interactive inbox of the landing page. The server sends it as a still, so the first
 * paint costs no JavaScript; the working preview and its chart library load once the page
 * is idle, or as soon as someone reaches for it, and take the still's place.
 */
export const InboxPreview = ({
  emptyAction,
  now,
}: {
  /** The call to action offered once everything is answered. */
  emptyAction: ReactNode;
  /** When the page was asked for, which dates the still's sample asks. */
  now: number;
}) => {
  const holder = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState<Live | null>(null);

  useEffect(() => {
    const still = holder.current;
    if (!still) {
      return;
    }
    let started = false;
    let cancelled = false;
    const load = async () => {
      if (started) {
        return;
      }
      started = true;
      try {
        const [{ InboxPreviewLive: Preview }, { ChartBlock: Chart }] =
          await loadLive();
        if (cancelled) {
          return;
        }
        // The still's plot is already the right size, so the real chart starts from it.
        const plot = still.querySelector("[data-slot=chart]");
        const initialSize = plot?.clientWidth
          ? { width: plot.clientWidth, height: plot.clientHeight }
          : undefined;
        startTransition(() =>
          setLive({
            Preview,
            chart: { Chart, initialSize },
            takeFocus: still.contains(document.activeElement),
          })
        );
      } catch {
        // The still stays. The next reach for it tries again, where the browser lets a
        // failed import be asked for twice.
        started = false;
      }
    };

    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(load, { timeout: 2000 })
      : window.setTimeout(load, 200);
    for (const type of INTENT_EVENTS) {
      still.addEventListener(type, load, { passive: true });
    }
    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) {
        window.cancelIdleCallback(idle);
      } else {
        window.clearTimeout(idle);
      }
      for (const type of INTENT_EVENTS) {
        still.removeEventListener(type, load);
      }
    };
  }, []);

  if (live) {
    return (
      <ChartRenderer value={live.chart}>
        <live.Preview emptyAction={emptyAction} takeFocus={live.takeFocus} />
      </ChartRenderer>
    );
  }

  return Still ? (
    <div ref={holder} className={PREVIEW_HEIGHT}>
      <Suspense>
        <Still now={now} />
      </Suspense>
    </div>
  ) : (
    // An empty __html tells React to leave the server's still in place while it hydrates.
    <div
      ref={holder}
      className={PREVIEW_HEIGHT}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: "" }}
    />
  );
};
