import { Card } from "@rebots/ui/components/card";
import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

import { funkyLayout } from "@/components/brand/funky-letters";
import type { StopMotionLoop } from "@/components/landing/stop-motion-loop";

import { clamp, easeOut, frameAt, pose, progress } from "./motion";

/** The upright cut, for phones: ?cut=mobile. */
export const UPRIGHT =
  new URLSearchParams(location.search).get("cut") === "mobile";
export const WIDTH = UPRIGHT ? 1080 : 1920;
export const HEIGHT = UPRIGHT ? 2340 : 1080;

export interface TimedLine {
  text: string;
  scale?: number;
  /** When its first letter lands. */
  at: number;
}

const LETTER_EVERY = 1 / 30;

/** A headline in dancing letters, stamped on one letter after the other. */
export const Headline = ({
  lines,
  time,
  size,
  centred = false,
  style,
}: {
  lines: readonly TimedLine[];
  time: number;
  size: number;
  /** For a shot with a single idea: the lines stand on the frame's own axis. */
  centred?: boolean;
  style?: CSSProperties;
}) => (
  <div
    className={centred ? "headline centred" : "headline"}
    style={{ fontSize: size, ...style }}
  >
    {funkyLayout(lines).lines.map((line, index) => (
      <div
        key={line.id}
        className="funky-line"
        style={
          {
            "--funky-scale": line.scale,
            "--funky-inset": centred ? 0 : line.inset,
          } as CSSProperties
        }
      >
        {line.letters.map((letter) => {
          const at = (lines[index]?.at ?? 0) + letter.id * LETTER_EVERY;
          if (letter.char === " ") {
            return " ";
          }
          return (
            <span
              key={letter.id}
              className="funky-letter"
              style={
                {
                  "--funky-rotate": `${letter.rotate}deg`,
                  "--funky-shift": `${letter.shift}em`,
                  opacity: time >= at ? 1 : 0,
                  scale: pose(time, at, [1.45, 0.92, 1.04, 1]),
                  // The first pulls of a print: the blue is not in register yet.
                  textShadow: pose(time, at, [
                    "0.07em 0.05em 0 var(--riso-blue)",
                    "-0.04em 0.03em 0 var(--riso-blue)",
                    "0.02em 0 0 var(--riso-blue)",
                    "none",
                  ]),
                } as CSSProperties
              }
            >
              {letter.char}
            </span>
          );
        })}
      </div>
    ))}
  </div>
);

/** A line of Geist that rises in as one piece. */
export const Line = ({
  at,
  time,
  children,
  style,
}: {
  at: number;
  time: number;
  children: ReactNode;
  style?: CSSProperties;
}) => {
  const shown = easeOut(progress(time, at, at + 0.35));
  return (
    <p
      className="line"
      style={{ opacity: shown, translate: `0 ${(1 - shown) * 28}px`, ...style }}
    >
      {children}
    </p>
  );
};

/** One of the landing's stop-motion drawings, on the frame of `time`. */
export const Loop = ({
  loop,
  ratio,
  time,
  style,
}: {
  loop: StopMotionLoop;
  ratio: number;
  time: number;
  style?: CSSProperties;
}) => {
  const frame = frameAt(loop.holds, time);
  const column = frame % loop.columns;
  const row = Math.floor(frame / loop.columns);
  return (
    <div
      style={{
        position: "absolute",
        aspectRatio: ratio,
        backgroundImage: `url(${loop.sheet})`,
        backgroundSize: `${loop.columns * 100}% ${loop.rows * 100}%`,
        backgroundPosition: `${(column / Math.max(1, loop.columns - 1)) * 100}% ${(row / Math.max(1, loop.rows - 1)) * 100}%`,
        ...style,
      }}
    />
  );
};

/** A paper ticket with one question on it. */
export const Ticket = ({
  bot,
  dot = true,
  children,
  style,
}: {
  bot: string;
  /** Whether it still waits for an answer. */
  dot?: boolean;
  children: ReactNode;
  style?: CSSProperties;
}) => (
  <div className="ticket" style={style}>
    <Card variant="torn">
      <div className="ticket-text">
        <span>{bot}</span>
        {children}
      </div>
      {dot ? <i className="waiting-marker ticket-dot" /> : null}
    </Card>
  </div>
);

/** The dots of a riso print, larger toward one corner. Drawn once: it never moves. */
export const Dots = ({
  color,
  from,
  reach = 0.62,
}: {
  color: string;
  /** The corner the dots grow toward, in fractions of the frame. */
  from: readonly [number, number];
  reach?: number;
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [x0, y0] = from;
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) {
      return;
    }
    const gap = 22;
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = color;
    for (let row = 0; row * gap * 0.5 <= HEIGHT + gap; row += 1) {
      for (let column = 0; column * gap <= WIDTH + gap; column += 1) {
        const x = column * gap + (row % 2 ? gap / 2 : 0);
        const y = row * gap * 0.5;
        const away = Math.hypot(x / WIDTH - x0, (y / HEIGHT - y0) * 0.7);
        const radius = clamp(1 - away / reach) * gap * 0.42;
        if (radius > 0.6) {
          context.beginPath();
          context.arc(x, y, radius, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  }, [color, x0, y0, reach]);
  return <canvas ref={canvas} className="fill" width={WIDTH} height={HEIGHT} />;
};

export interface Wipe {
  /** When the frame is covered, and the next scene takes over. */
  at: number;
  color: string;
}

const WIPE = 0.32;

/** Halftone dots that swell from the left until they are the next scene's paper. */
export const Wipes = ({
  time,
  wipes,
}: {
  time: number;
  wipes: readonly Wipe[];
}) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wipe = wipes.find(({ at }) => time >= at - WIPE && time < at);
  const amount = wipe ? progress(time, wipe.at - WIPE, wipe.at) : 0;
  const color = wipe?.color ?? "";
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) {
      return;
    }
    context.clearRect(0, 0, WIDTH, HEIGHT);
    if (!amount) {
      return;
    }
    const gap = 60;
    context.fillStyle = color;
    for (let row = -1; row * gap * 0.5 <= HEIGHT + gap; row += 1) {
      for (let column = -1; column * gap <= WIDTH + gap; column += 1) {
        const x = column * gap + (row % 2 ? gap / 2 : 0);
        const y = row * gap * 0.5;
        const late = (x / WIDTH) * 0.6 + (y / HEIGHT) * 0.12;
        const radius = clamp((amount * 1.02 - late) / 0.28) * gap * 0.54;
        if (radius > 0) {
          context.beginPath();
          context.arc(x, y, radius, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  }, [amount, color]);
  return (
    <canvas ref={canvas} className="fill wipes" width={WIDTH} height={HEIGHT} />
  );
};
