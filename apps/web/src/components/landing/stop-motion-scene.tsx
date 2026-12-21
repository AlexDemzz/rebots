import { cn } from "@rebots/ui/lib/utils";
import { useEffect, useImperativeHandle, useMemo, useState } from "react";
import type { CSSProperties, ComponentProps, Ref } from "react";

import type { StopMotionLoop } from "./stop-motion-loop";

export interface StopMotionHandle {
  /** Jumps to a frame and loops on from there, without waiting. */
  jump: (frame: number) => void;
  /** Stops the loop and stays on one frame. */
  show: (frame: number) => void;
  /** Stops the loop and shows the still. */
  rest: () => void;
  /** Changes how fast the loop runs, from the frame it is on. */
  speed: (rate: number) => void;
}

/**
 * The loop over a sheet of frames, outside React: what the page asks of it can arrive
 * before the sheet has loaded, and it waits for it. Only a press fetches the sheet; the
 * loop itself waits for the scene to come near, which fetches it.
 */
const stopMotion = (
  { holds, columns, rows }: StopMotionLoop,
  { fetch, reveal }: { fetch: () => void; reveal: (showing: boolean) => void }
) => {
  let sheet: HTMLImageElement | null = null;
  let loop: Animation | null = null;
  let loaded = false;
  let onScreen = false;
  let rate = 1;
  let waiting: (() => void) | null = null;

  // The sheet moves by its own size: a column is 100/columns % of its width.
  const at = (frame: number) =>
    `${(-100 * (frame % columns)) / columns}% ${(-100 * Math.floor(frame / columns)) / rows}%`;
  const starts = holds.map((_, frame) =>
    holds.slice(0, frame).reduce((sum, hold) => sum + hold, 0)
  );
  const cycle = holds.reduce((sum, hold) => sum + hold, 0);

  const whenLoaded = (action: () => void, { fetching = true } = {}) => {
    if (loaded) {
      action();
      return;
    }
    waiting = action;
    if (fetching) {
      fetch();
    }
  };

  // Runs while it can be seen, and holds its frame while it cannot.
  const follow = () => {
    if (onScreen && !document.hidden) {
      loop?.play();
    } else {
      loop?.pause();
    }
  };

  // One step per frame: the sheet jumps to the next cell when the hold before it ends.
  const start = (frame: number) => {
    if (!sheet) {
      return;
    }
    if (!loop) {
      sheet.style.translate = "";
      loop = sheet.animate(
        [
          ...holds.map((_, index) => ({
            translate: at(index),
            offset: starts[index] / cycle,
            easing: "steps(1, end)",
          })),
          { translate: at(holds.length - 1), offset: 1 },
        ],
        { duration: cycle, iterations: Number.POSITIVE_INFINITY }
      );
      loop.updatePlaybackRate(rate);
    }
    loop.currentTime = starts[frame] ?? 0;
    follow();
    reveal(true);
  };

  const stop = () => {
    loop?.cancel();
    loop = null;
  };

  return {
    attach: (element: HTMLImageElement | null) => {
      sheet = element;
    },
    loaded: () => {
      loaded = true;
      waiting?.();
      waiting = null;
    },
    seen: (visible: boolean) => {
      onScreen = visible;
      follow();
    },
    follow,
    run: () => whenLoaded(() => start(0), { fetching: false }),
    jump: (frame: number) => whenLoaded(() => start(frame)),
    show: (frame: number) =>
      whenLoaded(() => {
        stop();
        if (sheet) {
          sheet.style.translate = at(frame);
        }
        reveal(true);
      }),
    rest: () => {
      waiting = null;
      stop();
      reveal(false);
    },
    speed: (next: number) => {
      rate = next;
      loop?.updatePlaybackRate(next);
    },
  };
};

/**
 * A drawing that plays as a stop-motion loop. The still is what loads, and it is one frame
 * of the loop. The frames come as one sheet, fetched a screen before the scene arrives when
 * it loops, or on the first press when it does not, and decoded before they show. With
 * `looping`, the loop runs while the scene is on screen and the tab is visible, and picks up
 * where it stopped.
 */
export const StopMotionScene = ({
  still,
  loop,
  looping,
  ref,
  className,
}: {
  still: Pick<
    ComponentProps<"img">,
    "src" | "srcSet" | "sizes" | "alt" | "width" | "height"
  >;
  loop: StopMotionLoop;
  looping: boolean;
  ref?: Ref<StopMotionHandle>;
  className?: string;
}) => {
  const [scene, setScene] = useState<HTMLSpanElement | null>(null);
  const [fetching, setFetching] = useState(false);
  const [showing, setShowing] = useState(false);
  const motion = useMemo(
    () =>
      stopMotion(loop, { fetch: () => setFetching(true), reveal: setShowing }),
    [loop]
  );

  useImperativeHandle(ref, () => motion, [motion]);

  useEffect(() => {
    if (looping) {
      motion.run();
    }
    return motion.rest;
  }, [motion, looping]);

  useEffect(() => {
    if (!scene || !looping) {
      return;
    }
    // A screen ahead, so the frames are there when the scene arrives.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setFetching(true);
          near.disconnect();
        }
      },
      { rootMargin: "100% 0px" }
    );
    near.observe(scene);
    return () => near.disconnect();
  }, [scene, looping]);

  useEffect(() => {
    if (!scene) {
      return;
    }
    const seen = new IntersectionObserver(([entry]) =>
      motion.seen(entry?.isIntersecting ?? false)
    );
    seen.observe(scene);
    document.addEventListener("visibilitychange", motion.follow);
    return () => {
      seen.disconnect();
      document.removeEventListener("visibilitychange", motion.follow);
    };
  }, [motion, scene]);

  return (
    <span
      ref={setScene}
      className={cn("relative block overflow-clip", className)}
    >
      <img
        {...still}
        alt={still.alt}
        loading="lazy"
        className={cn("h-auto w-full", showing && "opacity-0")}
      />
      {fetching && (
        <img
          ref={motion.attach}
          // Including the grid shape busts the 1-day asset cache whenever a sheet's
          // rows, columns or frame count change, so an older strip cannot be sliced
          // with a newer grid.
          src={`${loop.sheet}?grid=${loop.columns}x${loop.rows}x${loop.frames.length}`}
          alt=""
          aria-hidden
          // Decoded before it is shown: a sheet this big would otherwise leave a blank
          // frame between the still and the first frame.
          decoding="sync"
          onLoad={async (event) => {
            await event.currentTarget.decode().catch(() => null);
            motion.loaded();
          }}
          className={cn(
            "absolute top-0 left-0 h-(--sheet-height) w-(--sheet-width) max-w-none",
            !showing && "opacity-0"
          )}
          style={
            {
              "--sheet-width": `${loop.columns * 100}%`,
              "--sheet-height": `${loop.rows * 100}%`,
            } as CSSProperties
          }
        />
      )}
    </span>
  );
};
