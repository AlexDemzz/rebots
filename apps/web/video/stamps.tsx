import type { CSSProperties } from "react";

import { PLATFORMS } from "@/components/brand/platforms";

import cues from "./cues";
import { lastOf, pose } from "./motion";
import { Headline } from "./pieces";

type Ink = "outline" | "solid" | "yellow";

// Where each stamp lands: its middle, its tilt, its size. The first ones keep to the bare
// paper. Then the robot loses its temper, and the headline gets its share.
const HITS: readonly (readonly [number, number, number, number, Ink])[] = [
  [330, 930, -6, 1, "outline"],
  [1000, 110, 5, 1, "solid"],
  [860, 940, 4, 1, "yellow"],
  [330, 120, -8, 1.05, "solid"],
  [1420, 960, -5, 1.05, "outline"],
  [1610, 110, 7, 1.05, "yellow"],
  [840, 740, -10, 1.1, "outline"],
  [190, 640, 8, 1.1, "yellow"],
  [1130, 330, -7, 1.1, "outline"],
  [600, 270, 6, 1.15, "yellow"],
  [1690, 700, -9, 1.15, "solid"],
  [300, 400, -12, 1.2, "outline"],
  [780, 520, 9, 1.2, "solid"],
  [1330, 760, 6, 1.2, "yellow"],
  [500, 640, -5, 1.25, "outline"],
  [1500, 340, -8, 1.25, "outline"],
  [150, 830, 11, 1.25, "solid"],
  [860, 180, -6, 1.3, "outline"],
  [1100, 600, 10, 1.3, "yellow"],
  [420, 510, 7, 1.35, "solid"],
  [1650, 930, 8, 1.3, "outline"],
  [700, 850, -9, 1.4, "yellow"],
  [1370, 540, -5, 1.45, "solid"],
  [560, 380, -7, 1.6, "outline"],
];

/** Every agent, stamped on the page faster and faster, headline or not. */
export const Stamps = ({ time }: { time: number }) => {
  const { stamps } = cues.plug;
  const last = lastOf(stamps, time + 0.06);
  const current = last === undefined ? undefined : HITS[stamps.indexOf(last)];
  return (
    <>
      {HITS.map(([x, y, turn, size, ink], index) => {
        const at = stamps[index] ?? 0;
        const platform = PLATFORMS[index % PLATFORMS.length];
        return platform ? (
          <div
            key={`${x}-${y}`}
            className={`brand-stamp ${ink}`}
            style={{
              left: x,
              top: y,
              fontSize: 84 * size,
              rotate: `${turn}deg`,
              scale: pose(time, at, [1.5, 0.93, 1.04, 1]),
              visibility: time >= at ? undefined : "hidden",
            }}
          >
            <i
              style={
                { "--logo": `url(/logos/${platform.id}.svg)` } as CSSProperties
              }
            />
            <Headline
              time={0}
              size={84 * size}
              style={{ position: "relative" }}
              lines={[{ text: platform.name, at: -2 }]}
            />
          </div>
        ) : null;
      })}
      {current && last !== undefined ? (
        <img
          src="/illustrations/stamp.webp"
          alt=""
          style={{
            position: "absolute",
            width: 190,
            left: current[0] + 40,
            top:
              current[1] -
              330 +
              pose(time, last - 0.06, [-90, 0, 0, -70, -110]),
            rotate: `${pose(time, last - 0.06, [-10, 0, 3, 8, 4])}deg`,
          }}
        />
      ) : null}
    </>
  );
};
