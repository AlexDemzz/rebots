import { cn } from "@rebots/ui/lib/utils";
import { useEffect, useImperativeHandle, useMemo, useState } from "react";
import type { CSSProperties, ComponentProps, Ref } from "react";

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
 * The loop over a strip of frames, outside React: what the page asks of it can arrive
 * before the strip has loaded, and it waits for it.
 */
const stopMotion = (
  holds: readonly number[],
  { fetch, reveal }: { fetch: () => void; reveal: (showing: boolean) => void }
) => {
  let strip: HTMLImageElement | null = null;
  let loop: Animation | null = null;
  let loaded = false;
  let onScreen = false;
  let rate = 1;
  let waiting: (() => void) | null = null;

  const at = (frame: number) => `${(-100 * frame) / holds.length}% 0`;
  const starts = holds.map((_, frame) =>
    holds.slice(0, frame).reduce((sum, hold) => sum + hold, 0)
  );
  const cycle = holds.reduce((sum, hold) => sum + hold, 0);

  const whenLoaded = (action: () => void) => {
    if (loaded) {
      action();
    } else {
      waiting = action;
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

  // One step per frame: the strip jumps a frame to the left when the hold before it ends.
  const start = (frame: number) => {
    if (!strip) {
      return;
    }
    if (!loop) {
      strip.style.translate = "";
      loop = strip.animate(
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
      strip = element;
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
    run: () => whenLoaded(() => start(0)),
    jump: (frame: number) => whenLoaded(() => start(frame)),
    show: (frame: number) =>
      whenLoaded(() => {
        stop();
        if (strip) {
          strip.style.translate = at(frame);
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
 * A drawing that plays as a stop-motion loop. The still is what loads, and it is the first
 * frame of the loop. The frames come as one strip, side by side, fetched a screen before
 * the scene arrives and decoded before they show. With `looping`, the loop runs while the
 * scene is on screen and the tab is visible, and picks up where it stopped.
 */
export const StopMotionScene = ({
  still,
  strip,
  holds,
  looping,
  ref,
  className,
}: {
  still: Pick<
    ComponentProps<"img">,
    "src" | "srcSet" | "sizes" | "alt" | "width" | "height"
  >;
  /** The frames side by side in one image, each the size of the still, the still first. */
  strip: string;
  /** How long each frame is held, in milliseconds, one per frame of the strip. */
  holds: readonly number[];
  looping: boolean;
  ref?: Ref<StopMotionHandle>;
  className?: string;
}) => {
  const [scene, setScene] = useState<HTMLSpanElement | null>(null);
  const [fetching, setFetching] = useState(false);
  const [showing, setShowing] = useState(false);
  const motion = useMemo(
    () =>
      stopMotion(holds, { fetch: () => setFetching(true), reveal: setShowing }),
    [holds]
  );

  useImperativeHandle(ref, () => motion, [motion]);

  useEffect(() => {
    if (looping) {
      motion.run();
    }
    return motion.rest;
  }, [motion, looping]);

  useEffect(() => {
    if (!scene) {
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
    const seen = new IntersectionObserver(([entry]) =>
      motion.seen(entry?.isIntersecting ?? false)
    );
    seen.observe(scene);
    document.addEventListener("visibilitychange", motion.follow);
    return () => {
      near.disconnect();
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
          src={strip}
          alt=""
          aria-hidden
          // Decoded before it is shown: a strip this wide would otherwise leave a blank
          // frame between the still and the first frame.
          decoding="sync"
          onLoad={async (event) => {
            await event.currentTarget.decode().catch(() => null);
            motion.loaded();
          }}
          className={cn(
            "absolute top-0 left-0 h-full w-(--strip-width) max-w-none",
            !showing && "opacity-0"
          )}
          style={{ "--strip-width": `${holds.length * 100}%` } as CSSProperties}
        />
      )}
    </span>
  );
};
