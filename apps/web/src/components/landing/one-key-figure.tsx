import { Kbd } from "@rebots/ui/components/kbd";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";

import { shouldPlayOnKey } from "./one-key-keys";
import {
  ONE_KEY_HOLDS,
  ONE_KEY_PRESSED,
  ONE_KEY_STRIP,
} from "./one-key-motion";
import { StopMotionScene } from "./stop-motion-scene";
import type { StopMotionHandle } from "./stop-motion-scene";

const LESS_MOTION = "(prefers-reduced-motion: reduce)";

/** How much faster the loop runs while a mouse rests on it. */
const HOVER_RATE = 1.75;

const watchMotion = (notify: () => void) => {
  const query = window.matchMedia(LESS_MOTION);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

// A press never waits: the key goes down now, whatever the loop was showing. With less
// motion it only goes down, and letting go brings the drawing back.
const press = (player: StopMotionHandle | null, still: boolean) => {
  if (still) {
    player?.show(ONE_KEY_PRESSED);
  } else {
    player?.jump(ONE_KEY_PRESSED);
  }
};

/**
 * Step 3 of "How it works", as the key it talks about. It loops by itself while in view:
 * a robot presses the key and the answer goes down the tube to the robot that asked.
 * Pressing it, or the 1 of the keyboard while it is in view, jumps the loop to the press.
 * With less motion asked for, nothing loops: the key goes down while held and the drawing
 * is back on release, with nothing travelling in between.
 */
export const OneKeyFigure = ({ className }: { className?: string }) => {
  const figure = useRef<HTMLElement>(null);
  const player = useRef<StopMotionHandle>(null);
  const inView = useRef(false);
  const description = useId();
  const lessMotion = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(LESS_MOTION).matches,
    () => false
  );

  const down = () => press(player.current, lessMotion);
  const up = () => {
    if (lessMotion) {
      player.current?.rest();
    }
  };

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
    const whenDown = (event: KeyboardEvent) => {
      if (shouldPlayOnKey(event, { inView: inView.current })) {
        press(player.current, lessMotion);
      }
    };
    const whenUp = (event: KeyboardEvent) => {
      if (lessMotion && event.key === "1" && inView.current) {
        player.current?.rest();
      }
    };
    document.addEventListener("keydown", whenDown);
    document.addEventListener("keyup", whenUp);
    return () => {
      document.removeEventListener("keydown", whenDown);
      document.removeEventListener("keyup", whenUp);
    };
  }, [lessMotion]);

  return (
    <figure ref={figure} className={className}>
      <button
        type="button"
        aria-label="Press 1"
        aria-keyshortcuts="1"
        aria-describedby={description}
        className="outline-ink block w-full cursor-pointer touch-manipulation rounded-xl outline-offset-4 select-none focus-visible:outline-2"
        onClick={lessMotion ? undefined : down}
        onPointerDown={lessMotion ? down : undefined}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") {
            player.current?.speed(HOVER_RATE);
          }
        }}
        onPointerLeave={() => {
          up();
          player.current?.speed(1);
        }}
        onKeyDown={(event) => {
          if (
            lessMotion &&
            !event.repeat &&
            [" ", "Enter"].includes(event.key)
          ) {
            down();
          }
        }}
        onKeyUp={(event) => {
          if ([" ", "Enter"].includes(event.key)) {
            up();
          }
        }}
      >
        <StopMotionScene
          ref={player}
          still={{
            src: "/illustrations/one-key.webp",
            alt: "",
            width: 1200,
            height: 800,
          }}
          strip={ONE_KEY_STRIP}
          holds={ONE_KEY_HOLDS}
          looping={!lessMotion}
        />
      </button>
      <span id={description} className="sr-only">
        A robot presses a giant yellow key marked 1. A blue tube carries a
        ticket from the key to a second robot, who catches it and tucks it into
        its pocket.
      </span>
      <p aria-hidden className="text-muted-foreground mt-2 text-center text-xs">
        <span className="pointer-coarse:hidden">
          Press <Kbd>1</Kbd>
        </span>
        <span className="hidden pointer-coarse:inline">Tap the key</span>
      </p>
    </figure>
  );
};
