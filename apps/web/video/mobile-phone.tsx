import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

import hand from "../illustrations/video/phone/hand.png";
import { clamp, easeInOut, mix, progress } from "./motion";

// The real app on an iPhone: scripts/store-images films it in the simulator, and render.mjs lays
// the frames out in out/clips. Everything here is in points of that screen.
export const SCREEN = { width: 440, height: 956 };

type Point = readonly [number, number];

const SWIPE: readonly Point[] = [
  [190, 470],
  [325, 452],
  [392, 452],
];

/** What the finger does in each clip, in the order it was filmed. */
const GESTURES = {
  list: [[[170, 568]], [[110, 799]]],
  pile: [SWIPE, [[325, 838]], SWIPE],
} satisfies Record<string, readonly (readonly Point[])[]>;

export type ClipName = keyof typeof GESTURES;

/** The frames of a clip, and the first and last one of each movement, one per gesture. */
interface Clip {
  count: number;
  rate: number;
  moves: readonly (readonly [number, number])[];
}

const clips = new Map<ClipName, { clip: Clip; frames: ImageBitmap[] }>();

const loadClip = async (name: ClipName) => {
  const answer = await fetch(`/out/clips/${name}/clip.json`);
  const clip: Clip = await answer.json();
  const frames = await Promise.all(
    Array.from({ length: clip.count }, async (_, index) => {
      const file = String(index + 1).padStart(4, "0");
      const frame = await fetch(`/out/clips/${name}/${file}.jpg`);
      return createImageBitmap(await frame.blob());
    })
  );
  clips.set(name, { clip, frames });
};

export const loadClips = () =>
  Promise.all([loadClip("list"), loadClip("pile")]);

/** The app as it is at `time`: each movement plays from its hit, and it stands still in between. */
const App = ({
  name,
  hits,
  time,
}: {
  name: ClipName;
  hits: readonly number[];
  time: number;
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const loaded = clips.get(name);
  const current = hits.filter((at) => time >= at).length - 1;
  const [first = 1, last = 1] = loaded?.clip.moves[Math.max(0, current)] ?? [];
  const index =
    current === -1
      ? first - 1
      : Math.min(
          last,
          first +
            Math.floor(
              (time - (hits[current] ?? 0)) * (loaded?.clip.rate ?? 30)
            )
        );
  useLayoutEffect(() => {
    const frame = loaded?.frames[index];
    if (frame) {
      canvas.current?.getContext("2d")?.drawImage(frame, 0, 0);
    }
  }, [loaded, index]);
  return (
    <canvas
      ref={canvas}
      width={loaded?.frames[0]?.width}
      height={loaded?.frames[0]?.height}
      style={{ width: "100%", height: "100%" }}
    />
  );
};

const HAND = { size: 340, tip: [0.135, 0.05] } as const;
const AWAY: Point = [560, 1040];
/** From one gesture to the next, or in and out of the frame. */
const REACH = 0.4;
/** When a swipe passes each of its points, in seconds. */
const PASSES = [0, 0.26, 0.52];
const TAP = 0.16;

const between = (from: Point, to: Point, amount: number): Point => [
  mix(from[0], to[0], amount),
  mix(from[1], to[1], amount),
];

const fingerAt = (name: ClipName, hits: readonly number[], time: number) => {
  const gestures: readonly (readonly Point[])[] = GESTURES[name];
  const touches = gestures.map((path, index) => {
    const hit = hits[index] ?? Number.POSITIVE_INFINITY;
    const tap = path.length === 1;
    // The app moves a moment after the finger does.
    const at = hit - (tap ? 0.09 : 0.04);
    return {
      at,
      until: at + (tap ? TAP + 0.09 : (PASSES.at(-1) ?? 0)),
      from: path[0] ?? AWAY,
      to: path.at(-1) ?? AWAY,
      path,
    };
  });
  const now = touches.find(({ at, until }) => time >= at && time < until);
  if (now) {
    const [start = AWAY, middle = start, end = middle] = now.path;
    const since = time - now.at;
    const [, half = 0, whole = 0] = PASSES;
    return {
      point:
        since < half
          ? between(start, middle, progress(since, 0, half))
          : between(middle, end, progress(since, half, whole)),
      lift: 0,
    };
  }
  const next = touches.find(({ at }) => time < at);
  const before =
    touches[touches.filter(({ until }) => time >= until).length - 1];
  const stays = next && before && next.at - before.until < REACH * 1.6;
  if (next && (stays || time >= next.at - REACH)) {
    const begins = stays ? before.until : next.at - REACH;
    const amount = easeInOut(progress(time, begins, next.at));
    const [x, y] = between(stays ? before.to : AWAY, next.from, amount);
    return {
      point: [x, y - Math.sin(amount * Math.PI) * 30] as const,
      lift: 1 - progress(time, next.at - 0.07, next.at),
    };
  }
  const amount = before
    ? progress(time, before.until, before.until + REACH) ** 2
    : 1;
  return {
    point: between(before?.to ?? AWAY, AWAY, amount),
    lift: Math.min(1, amount * 3),
  };
};

/** The iPhone, `width` pixels wide, its middle at `x` and its top at `y`, with the glove on it. */
export const MobilePhone = ({
  clip,
  hits,
  time,
  x,
  y,
  width,
  turn = 0,
  children,
}: {
  clip: ClipName;
  hits: readonly number[];
  time: number;
  x: number;
  y: number;
  width: number;
  turn?: number;
  children?: ReactNode;
}) => {
  const zoom = width / SCREEN.width;
  const { point, lift } = fingerAt(clip, hits, time);
  const size = HAND.size * (1 + lift * 0.05);
  // The phone gives a little under the finger.
  const held = 1 - clamp(lift);
  return (
    <div
      className="mobile-phone"
      style={{
        ...SCREEN,
        left: x - SCREEN.width / 2,
        top: y,
        scale: zoom * (1 - held * 0.006),
        rotate: `${turn + held * 0.5}deg`,
      }}
    >
      <div className="mobile-screen">
        <App name={clip} hits={hits} time={time} />
        <i className="mobile-island" />
      </div>
      {children}
      <img
        src={hand}
        alt=""
        className="phone-hand"
        style={{
          width: size,
          left: point[0] - size * HAND.tip[0],
          top: point[1] - size * HAND.tip[1] - lift * 12,
        }}
      />
    </div>
  );
};
