import { cn } from "@rebots/ui/lib/utils";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { CSSProperties, ComponentProps } from "react";

import type { StopMotionLoop } from "./stop-motion-loop";

const LESS_MOTION = "(prefers-reduced-motion: reduce)";

const watchMotion = (notify: () => void) => {
  const query = window.matchMedia(LESS_MOTION);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/**
 * Plays a grid sheet of frames as a continuous stop-motion loop, outside React.
 */
const stopMotion = (
  { holds, columns, rows }: StopMotionLoop,
  reveal: (showing: boolean) => void
) => {
  let sheet: HTMLImageElement | null = null;
  let loop: Animation | null = null;
  let loaded = false;
  let onScreen = false;
  let active = false;

  // The sheet moves by its own size: a column is 100/columns % of its width.
  const at = (frame: number) =>
    `${(-100 * (frame % columns)) / columns}% ${(-100 * Math.floor(frame / columns)) / rows}%`;
  const starts = holds.map((_, frame) =>
    holds.slice(0, frame).reduce((sum, hold) => sum + hold, 0)
  );
  const cycle = holds.reduce((sum, hold) => sum + hold, 0);

  // Runs while it can be seen, and holds its frame while it cannot.
  const follow = () => {
    if (onScreen && !document.hidden) {
      loop?.play();
    } else {
      loop?.pause();
    }
  };

  // One step per frame: the sheet jumps to the next cell when the hold before it ends.
  const start = () => {
    if (!sheet || !loaded || !active) {
      return;
    }
    if (!loop) {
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
    }
    follow();
    reveal(true);
  };

  return {
    attach: (element: HTMLImageElement | null) => {
      sheet = element;
    },
    loaded: () => {
      loaded = true;
      start();
    },
    seen: (visible: boolean) => {
      onScreen = visible;
      follow();
    },
    follow,
    run: () => {
      active = true;
      start();
    },
    stop: () => {
      active = false;
      loop?.cancel();
      loop = null;
      reveal(false);
    },
  };
};

/**
 * A drawing that plays as a stop-motion loop. The still is what loads, and it is one frame
 * of the loop. The frames come as one sheet, fetched a screen before the scene arrives and
 * decoded before they show. The loop runs while the scene is on screen and the tab is
 * visible, and picks up where it stopped. With reduced motion, only the still is shown and
 * the sheet is never fetched.
 */
export const StopMotionScene = ({
  still,
  loop,
  className,
}: {
  still: Pick<
    ComponentProps<"img">,
    "src" | "srcSet" | "sizes" | "alt" | "width" | "height"
  >;
  loop: StopMotionLoop;
  className?: string;
}) => {
  const [scene, setScene] = useState<HTMLSpanElement | null>(null);
  const [fetching, setFetching] = useState(false);
  const [showing, setShowing] = useState(false);
  const lessMotion = useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(LESS_MOTION).matches,
    () => false
  );
  const looping = !lessMotion;
  const motion = useMemo(() => stopMotion(loop, setShowing), [loop]);

  useEffect(() => {
    if (looping) {
      motion.run();
    }
    return motion.stop;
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
