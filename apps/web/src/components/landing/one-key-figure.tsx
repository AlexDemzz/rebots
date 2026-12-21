import { Kbd } from "@rebots/ui/components/kbd";
import { useEffect, useRef } from "react";

import { shouldPlayOnKey } from "./one-key-keys";
import { ONE_KEY_LOOP, ONE_KEY_PRESSED } from "./one-key-motion";
import { StopMotionFigure } from "./stop-motion-figure";
import type { FigurePress } from "./stop-motion-figure";

/**
 * Step 3 of "How it works", as the key it talks about. It loops by itself while in view:
 * a robot presses the key and the answer goes down the tube to the robot that asked.
 * Pressing it, or the 1 of the keyboard while it is in view, jumps the loop to the press.
 * With less motion asked for, nothing loops: the key goes down while held and the drawing
 * is back on release, with nothing travelling in between.
 */
export const OneKeyFigure = ({ className }: { className?: string }) => {
  const figure = useRef<HTMLElement>(null);
  const keys = useRef<FigurePress>(null);
  const inView = useRef(false);

  useEffect(() => {
    const element = figure.current;
    if (!element) {
      return;
    }
    const seen = new IntersectionObserver(
      ([entry]) => {
        inView.current = (entry?.intersectionRatio ?? 0) >= 0.5;
      },
      { threshold: [0, 0.5] }
    );
    seen.observe(element);
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    // The physical key that pressed, so letting it go releases even when what it types
    // changed in between (Shift let go first on AZERTY) or the figure left the view.
    let held: string | null = null;
    const whenDown = (event: KeyboardEvent) => {
      if (shouldPlayOnKey(event, { inView: inView.current })) {
        held = event.code;
        keys.current?.press();
      }
    };
    const whenUp = (event: KeyboardEvent) => {
      if (held !== null && event.code === held) {
        held = null;
        keys.current?.release();
      }
    };
    document.addEventListener("keydown", whenDown);
    document.addEventListener("keyup", whenUp);
    return () => {
      document.removeEventListener("keydown", whenDown);
      document.removeEventListener("keyup", whenUp);
    };
  }, []);

  return (
    <StopMotionFigure
      ref={keys}
      figureRef={figure}
      className={className}
      loop={ONE_KEY_LOOP}
      action={ONE_KEY_PRESSED}
      still={{ src: "/illustrations/one-key.webp", width: 1200, height: 800 }}
      label="Press 1"
      keyShortcuts="1"
      description="A robot presses a giant yellow key marked 1. A blue tube carries a ticket from the key to a second robot, who catches it and tucks it into its pocket."
    >
      <p aria-hidden className="text-muted-foreground mt-2 text-center text-xs">
        <span className="pointer-coarse:hidden">
          Press <Kbd>1</Kbd>
        </span>
        <span className="hidden pointer-coarse:inline">Tap the key</span>
      </p>
    </StopMotionFigure>
  );
};
