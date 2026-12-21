import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useSyncExternalStore,
} from "react";
import type { ComponentProps, ReactNode, Ref } from "react";

import type { StopMotionLoop } from "./stop-motion-loop";
import { StopMotionScene } from "./stop-motion-scene";
import type { StopMotionHandle } from "./stop-motion-scene";

const LESS_MOTION = "(prefers-reduced-motion: reduce)";

/** How much faster a loop runs while a mouse rests on it. */
const HOVER_RATE = 1.75;

const watchMotion = (notify: () => void) => {
  const query = window.matchMedia(LESS_MOTION);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

export interface FigurePress {
  /** Shows the action now: the loop jumps to it, or with less motion it holds there. */
  press: () => void;
  /** With less motion, brings the still back. A loop carries on by itself. */
  release: () => void;
}

/**
 * A stop-motion loop as a button. It loops by itself while in view, and a mouse resting on
 * it speeds it up. Pressing it jumps the loop to the action and the loop carries on from
 * there. With less motion asked for, nothing loops: the action shows while the press is
 * held and the still is back on release, or when the press is lost to a blur.
 */
export const StopMotionFigure = ({
  loop,
  action,
  still,
  label,
  description,
  keyShortcuts,
  ref,
  figureRef,
  className,
  children,
}: {
  loop: StopMotionLoop;
  /** The frame a press shows. */
  action: number;
  still: Pick<
    ComponentProps<"img">,
    "src" | "srcSet" | "sizes" | "width" | "height"
  >;
  /** The button's name: what a press does. */
  label: string;
  /** What the drawing shows. */
  description: string;
  keyShortcuts?: string;
  ref?: Ref<FigurePress>;
  figureRef?: Ref<HTMLElement>;
  className?: string;
  /** Under the drawing, such as a hint. */
  children?: ReactNode;
}) => {
  const player = useRef<StopMotionHandle>(null);
  const descriptionId = useId();
  const lessMotion = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(LESS_MOTION).matches,
    () => false
  );

  const press = () => {
    if (lessMotion) {
      player.current?.show(action);
    } else {
      player.current?.jump(action);
    }
  };
  const release = () => {
    if (lessMotion) {
      player.current?.rest();
    }
  };

  useImperativeHandle(ref, () => ({ press, release }));

  useEffect(() => {
    if (!lessMotion) {
      return;
    }
    const lost = () => player.current?.rest();
    window.addEventListener("blur", lost);
    return () => window.removeEventListener("blur", lost);
  }, [lessMotion]);

  return (
    <figure ref={figureRef} className={className}>
      <button
        type="button"
        aria-label={label}
        aria-keyshortcuts={keyShortcuts}
        aria-describedby={descriptionId}
        className="outline-ink block w-full cursor-pointer touch-manipulation rounded-xl outline-offset-4 select-none focus-visible:outline-2"
        onClick={lessMotion ? undefined : press}
        onPointerDown={lessMotion ? press : undefined}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") {
            player.current?.speed(HOVER_RATE);
          }
        }}
        onPointerLeave={() => {
          release();
          player.current?.speed(1);
        }}
        onBlur={release}
        onKeyDown={(event) => {
          if (
            lessMotion &&
            !event.repeat &&
            [" ", "Enter"].includes(event.key)
          ) {
            press();
          }
        }}
        onKeyUp={(event) => {
          if ([" ", "Enter"].includes(event.key)) {
            release();
          }
        }}
      >
        <StopMotionScene
          ref={player}
          still={{ ...still, alt: "" }}
          loop={loop}
          looping={!lessMotion}
        />
      </button>
      <span id={descriptionId} className="sr-only">
        {description}
      </span>
      {children}
    </figure>
  );
};
