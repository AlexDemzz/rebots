import { memo } from "react";
import type { CSSProperties } from "react";

import { PLATFORMS } from "@/components/brand/platforms";

import cues, { PHONE, SWEEP } from "./cues";
import { pose } from "./motion";
import { Dots, Headline, WIDTH } from "./pieces";
import { HOP, Protester } from "./protest";

const { back, away } = cues;

/** The scene's own clock, in seconds from its start. */
export const WHEEL = {
  stop: back.stop - back.start,
  duration: (PHONE?.start ?? away.start) - back.start,
};

const FIRST = new Set(["grok", "claude", "muse", "openai"]);
const NAMES = [
  ...PLATFORMS.filter(({ id }) => FIRST.has(id)),
  ...PLATFORMS.filter(({ id }) => !FIRST.has(id)),
];

const ROW = 285;
/** How far one name turns the drum, in radians. */
const ARC = 0.72;
/** The blur adds up one instant every so many pixels, close enough to read as a streak. */
const EXPOSE_EVERY = 7;

const ANSWERED = {
  sign: "Yes!",
  x: WIDTH / 2,
  ground: 1082,
  height: 460,
  beat: HOP,
  late: 0,
  flipped: false,
};

/** How many names have gone by. It is already turning at 0, and never stops speeding up. */
const turnsAt = (time: number) => {
  // The first name is on its way up on the first frame: the wheel never stands still.
  const turned = back.gain * (Math.exp(back.rate * time) - 1) - back.headStart;
  // A name weighs a little as it passes the middle, without ever holding the wheel.
  return turned - 0.06 * Math.sin(turned * Math.PI * 2);
};

const Name = memo(({ index }: { index: number }) => {
  const platform = NAMES[index % NAMES.length];
  if (!platform) {
    return null;
  }
  return (
    <div className="wheel-name">
      <i
        style={{ "--logo": `url(/logos/${platform.id}.svg)` } as CSSProperties}
      />
      <Headline
        time={0}
        size={270}
        style={{ position: "relative" }}
        lines={[{ text: platform.name, at: -2 }]}
      />
    </div>
  );
});
Name.displayName = "Name";

/** The drum at one instant. Names flatten and fade as they turn away. */
const Drum = ({ turned, light }: { turned: number; light: number }) => (
  <div
    className="fill"
    style={{ opacity: light, mixBlendMode: "plus-lighter" }}
  >
    {[-2, -1, 0, 1, 2, 3].map((offset) => {
      const row = Math.floor(turned) + offset;
      const angle = (row - turned) * ARC;
      return Math.abs(angle) > 1.5 ? null : (
        <div
          key={row}
          className="wheel-row"
          style={{
            translate: `0 ${Math.sin(angle) * (ROW / ARC)}px`,
            scale: `1 ${Math.cos(angle)}`,
            opacity: Math.cos(angle) ** 2.5,
          }}
        >
          <Name index={(row + NAMES.length * 2) % NAMES.length} />
        </div>
      );
    })}
  </div>
);

/**
 * "Straight back to" whom? The names of the agents on a wheel that spins up until they
 * are one blur, and stops dead on the only one that matters.
 */
export const Wheel = ({ time }: { time: number }) => {
  const stopped = time >= WHEEL.stop;
  const turned = turnsAt(time);
  const speed = turned - turnsAt(time - 1 / 60);
  // Real motion blur: the shutter stays open all along the frame, and every name that
  // goes by leaves its share of light.
  const exposures = Math.max(1, Math.ceil((speed * ROW) / EXPOSE_EVERY));
  const shake = stopped ? pose(time, WHEEL.stop, [16, -9, 5, 0]) : speed * 5;
  const jitter = stopped ? shake : shake * Math.sin(time * 190);
  return (
    <>
      <Dots color="#f6c800" from={[0.5, 1.25]} reach={0.9} />
      {/* No wrapper around these: the wheel has to be printed on the yellow itself. */}
      <Headline
        centred
        time={time}
        size={190}
        style={{ top: 100 + jitter }}
        // Under the dots it is still being written; the squeegee prints it in one go.
        lines={[
          { text: "Straight back to", scale: 1.1, at: SWEEP ? -2 : -0.25 },
        ]}
      />
      {stopped ? (
        <Headline
          centred
          time={time}
          size={222}
          style={{
            top: 385 + jitter + pose(time, WHEEL.stop, [90, -30, 11, 0]),
          }}
          lines={[{ text: "the bot that asked.", at: -1 }]}
        />
      ) : (
        <div className="wheel" style={{ top: 290 + jitter }}>
          {Array.from({ length: exposures }, (_, exposure) => (
            <Drum
              key={exposure}
              turned={turned - (speed * exposure) / exposures}
              // Streaks spread the ink thin: give some back as they pile up.
              light={Math.min(1, (1 + Math.min(speed, 1.2)) / exposures)}
            />
          ))}
          <div className="wheel-shade" />
        </div>
      )}
      {/* A demonstrator of the first scene, with its answer on the sign. */}
      <div
        className="fill"
        style={{
          visibility: time >= WHEEL.stop + 0.1 ? undefined : "hidden",
          translate: `0 ${pose(time, WHEEL.stop + 0.1, [480, 170, -34, 12, 0])}px`,
        }}
      >
        <Protester bot={ANSWERED} time={time} />
      </div>
    </>
  );
};
