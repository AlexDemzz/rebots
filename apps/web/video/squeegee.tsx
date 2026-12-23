import type { ReactNode } from "react";

import flat from "../illustrations/video/squeegee/a.png";
import kick from "../illustrations/video/squeegee/kick.png";
import { mix, poseAt, progress } from "./motion";
import { HEIGHT, WIDTH } from "./pieces";

/** A little taller than the frame. */
const SIZE = Math.round(HEIGHT * 1.1574);
/** Where the rubber touches the frame, from the drawing's left edge. */
const BLADE = SIZE * 0.155;
const KICKS = [flat, kick];

const STREAKS = 27;
/** A dry brush: how late each streak of ink is, between 0 and 1. The same in every frame. */
const LATE = Array.from({ length: STREAKS }, (_, index) => {
  const grain = Math.abs(Math.sin(index * 12.9898) * 43_758.5453) % 1;
  return 0.12 + 0.88 * grain ** 1.4;
});

/** What the blade has gone over, from its edge at `x` to the right of the frame. */
const inked = (x: number, reach: number) => {
  const tall = HEIGHT / STREAKS;
  const edge = LATE.flatMap((late, index) => {
    const at = x + late * reach;
    const top = index * tall;
    // The end of a streak is blunt, with one hair of the brush longer than the others.
    return [
      `${at}px ${top}px`,
      `${at + reach * 0.05}px ${top + tall * 0.35}px`,
      `${at - reach * 0.03}px ${top + tall * 0.4}px`,
      `${at}px ${top + tall}px`,
    ];
  });
  return `polygon(${WIDTH}px 0, ${edge.join(", ")}, ${WIDTH}px ${HEIGHT}px)`;
};

/**
 * The print shop's own wipe. A giant squeegee crosses the frame from the right, with a
 * robot hanging on to it, scrapes the picture off and leaves the next one printed
 * behind it: the blue first, then the yellow over it.
 */
export const Squeegee = ({
  time,
  from,
  to,
  children,
}: {
  time: number;
  from: number;
  to: number;
  children: ReactNode;
}) => {
  const amount = progress(time, from, to);
  // It bursts in, drags on the wet ink, and lets go.
  const eased = amount + 0.09 * Math.sin(amount * Math.PI * 2);
  const blade = mix(WIDTH + 60, -SIZE, eased);
  const wet = Math.sin(amount * Math.PI);
  const step = Math.max(0, poseAt(time, from));
  const crossing = time >= from && time < to;
  return (
    <>
      <div
        className="fill"
        style={{
          background: "var(--riso-blue)",
          clipPath: inked(blade + 40, 90 * wet),
          visibility: crossing ? undefined : "hidden",
        }}
      />
      <div
        className="fill"
        style={{
          clipPath: crossing ? inked(blade + 80, 520 * wet) : undefined,
          visibility: time >= from ? undefined : "hidden",
        }}
      >
        {children}
      </div>
      {KICKS.map((src, index) => (
        <img
          key={src}
          src={src}
          alt=""
          style={{
            position: "absolute",
            width: SIZE,
            left: blade - BLADE,
            top: HEIGHT * -0.0787 + index * 6,
            visibility:
              crossing && step % KICKS.length === index ? undefined : "hidden",
          }}
        />
      ))}
    </>
  );
};
