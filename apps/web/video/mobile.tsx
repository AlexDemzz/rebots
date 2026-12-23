import { Card } from "@rebots/ui/components/card";
import type { CSSProperties } from "react";

import { PLATFORMS } from "@/components/brand/platforms";
import { ACCENT_BOT_LOOP } from "@/components/landing/accent-bot-motion";
import { PLUG_IN_LOOP } from "@/components/landing/plug-in-motion";

import plain from "../illustrations/video/plain.png";
import cues from "./cues.mobile.json";
import { FEED, FLOOD, Logo, Scene, Stamp, StampInk } from "./film";
import type { SceneProps } from "./film";
import { MobilePhone } from "./mobile-phone";
import {
  clamp,
  easeInOut,
  easeOut,
  lastOf,
  mix,
  pose,
  poseAt,
  progress,
} from "./motion";
import {
  Dots,
  HEIGHT,
  Headline,
  Line,
  Loop,
  Ticket,
  WIDTH,
  Wipes,
} from "./pieces";
import type { TimedLine, Wipe } from "./pieces";
import { HOP, Protester, SHOUT } from "./protest";
import type { Bot } from "./protest";
import { Squeegee } from "./squeegee";

// The launch film for a phone: the same script, upright, in 30 seconds, with the filmed app on an
// iPhone in place of the desktop inbox. App Store previews are 886 by 1920.

const YELLOW = "var(--brand)";
const PAPER = "var(--paper)";
const BLUE = "var(--riso-blue)";
const INK = "var(--ink)";
const AMBER = "#f6c800";
const SAND = "#efe9d3";
const NAVY = "#0b1f94";
const MIDDLE = WIDTH / 2;

const Title = ({
  time,
  top,
  size,
  lines,
  color,
}: {
  time: number;
  top: number;
  size: number;
  lines: readonly TimedLine[];
  color?: string;
}) => (
  <Headline
    centred
    time={time}
    size={size}
    style={{ top, color }}
    lines={lines}
  />
);

/** The land behind the crowd, and how it scales the rows of the wide film. */
const LAND = { height: 1580, top: HEIGHT - 1580 };
const CROWD: readonly Bot[] = [
  {
    signs: Array.from({ length: 11 }, () => "?"),
    at: 0.774,
    tall: 235,
    gap: 150,
  },
  {
    signs: ["Who?", "Now?", "?", "Ok?", "?", "How?", "Why?"],
    at: 0.815,
    tall: 390,
    gap: 225,
  },
  {
    signs: ["Today?", "Can I?", "14 or 21?", "Really?", "Send it?"],
    at: 0.89,
    tall: 610,
    gap: 320,
  },
  { signs: ["Merge?", "Yes or no?", "Refund?"], at: 1, tall: 930, gap: 470 },
].flatMap(({ signs, at, tall, gap }) =>
  signs.map((sign, index) => ({
    sign,
    x: MIDDLE + (index - (signs.length - 1) / 2) * gap,
    ground: LAND.top + LAND.height * at + (index % 2 ? -tall * 0.03 : 0),
    height: tall,
    beat: (index * 2 + signs.length) % 3 ? HOP : SHOUT,
    late: (index * 7 + signs.length) % 6,
    flipped: index % 2 === 1,
  }))
);

const Hook = ({ time }: SceneProps) => {
  const { start, second, third } = cues.hook;
  return (
    <Scene from={start} to={cues.flood.start} time={time} color={YELLOW}>
      <div
        className="fill"
        style={{
          scale: 1 + Math.max(0, poseAt(time, 0)) * 0.0022,
          transformOrigin: "50% 85%",
        }}
      >
        <img
          src={plain}
          alt=""
          style={{
            position: "absolute",
            top: LAND.top,
            left: "50%",
            height: LAND.height,
            translate: "-50% 0",
            maskImage: "linear-gradient(transparent, #000 16%)",
          }}
        />
        {CROWD.map((bot) => (
          <Protester key={`${bot.ground}-${bot.x}`} bot={bot} time={time} />
        ))}
      </div>
      <Title
        time={time}
        top={170}
        size={270}
        lines={[
          // On screen from the first frame, which stands for the video where it does not play.
          { text: "Your", scale: 1.25, at: -1 },
          { text: "bots have", scale: 0.92, at: second - 0.6 },
          { text: "questions.", scale: 0.88, at: third - 0.6 },
        ]}
      />
    </Scene>
  );
};

/** The order of the wide film, under the number it has in the filmed app. */
const sameOrder = (question: string) => question.replace("4821", "1042");

const Flood = ({ time }: SceneProps) => {
  const { start, tickets } = cues.flood;
  const landed = lastOf(tickets, time);
  const shake = landed === undefined ? 0 : pose(time, landed, [9, -5, 0]);
  return (
    <Scene from={start} to={cues.lost.start} time={time} color={PAPER}>
      <Dots color={SAND} from={[1, 1]} reach={0.9} />
      <div className="fill" style={{ translate: `${shake}px ${shake}px` }}>
        <Title
          time={time}
          top={640}
          size={330}
          lines={[
            { text: "Lots", scale: 1.5, at: start - 0.05 },
            { text: "of them.", scale: 0.92, at: start + 0.12 },
          ]}
        />
        {FLOOD.map(([bot, question, x, y, turn], index) => {
          const at = tickets[index] ?? 0;
          return (
            <Ticket
              key={question}
              bot={bot}
              style={{
                left: mix(-120, 430, (x + 120) / 1580) / 2.2,
                top: mix(60, 2060, (y - 20) / 780) / 2.2,
                zoom: 2.2,
                visibility: time >= at ? undefined : "hidden",
                rotate: `${turn + pose(time, at, [6, -2, 0])}deg`,
                scale: pose(time, at, [1.5, 0.95, 1]),
              }}
            >
              {sameOrder(question)}
            </Ticket>
          );
        })}
      </div>
    </Scene>
  );
};

const PILED: readonly (readonly [string, string, number, number, number])[] = [
  ["dev", "Upgrade the database?", 20, 1010, -8],
  ["social", "Delete that comment?", 330, 1880, 6],
  ["sales", "Give them 10% off?", 40, 1600, 9],
  ["press", "Is this quote fine?", 350, 1220, -5],
  ["travel", "Window or aisle?", 60, 2060, -10],
  ["design", "Ship the new logo?", 330, 960, 8],
  ["support", "Is this one urgent?", 0, 1330, -6],
  ["data", "Share the report?", 340, 1560, 5],
  ["ops", "Add a second server?", 170, 1760, -3],
];

const FEED_FOOT = 2010;
const FEED_GAP = 188;

/** "You answer a few. You forget the rest.": they push each other up, and then it all falls. */
const Lost = ({ time }: SceneProps) => {
  const { start, arrivals, stamped, piled, second, stop } = cues.lost;
  const running = Math.min(time, stop - 0.001);
  const top = (index: number) => {
    let pushed = 0;
    for (const at of arrivals) {
      pushed += running >= at ? pose(running, at, [0.55, 1.08, 1]) : 0;
    }
    return FEED_FOOT - FEED_GAP * (pushed - index - 1);
  };
  const drop = (index: number) =>
    Math.max(0, poseAt(time, stop) - (index % 3)) ** 2 * 60;
  const [target = 0, hit = 0] =
    stamped[
      Math.max(0, stamped.filter(([, at = 0]) => time >= at - 0.25).length - 1)
    ] ?? [];
  const lift = pose(time, hit - 0.25, [-60, -100, -70, 0, 0, -44, -60, -52]);
  return (
    <Scene from={start} to={cues.brand.start} time={time} color={PAPER}>
      <Dots color={SAND} from={[0, 1]} reach={0.9} />
      <div className="fill" style={{ clipPath: "inset(880px 0 0)" }}>
        {arrivals.map((arrival, index) => {
          const [bot, question] = FEED[index] ?? ["", ""];
          const answered = stamped.find(([ticket]) => ticket === index)?.[1];
          return (
            <Ticket
              key={arrival}
              bot={bot}
              dot={answered === undefined || time < answered}
              style={{
                left: 130 / 1.7,
                top: (top(index) + drop(index)) / 1.7,
                width: 480,
                rotate: `${[-2, 1.5, -1, 2.5][index % 4]}deg`,
                visibility: time >= arrival ? undefined : "hidden",
              }}
            >
              {sameOrder(question)}
              {answered === undefined ? null : (
                <Stamp
                  at={answered}
                  time={time}
                  style={{
                    position: "absolute",
                    right: 24,
                    top: 18,
                    rotate: "-7deg",
                  }}
                >
                  Yes
                </Stamp>
              )}
            </Ticket>
          );
        })}
        <img
          src="/illustrations/stamp.webp"
          alt=""
          style={{
            position: "absolute",
            width: 180,
            left: 730,
            top: top(target) - 225 + lift * 1.9,
            visibility:
              time >= (stamped[0]?.[1] ?? 0) - 0.25 && time < stop
                ? undefined
                : "hidden",
          }}
        />
        {PILED.map(([bot, question, x, y, turn], index) => {
          const at = piled[index] ?? 0;
          return (
            <Ticket
              key={question}
              bot={bot}
              style={{
                left: x / 1.7,
                top: (y + drop(index)) / 1.7,
                width: 410,
                visibility: time >= at ? undefined : "hidden",
                rotate: `${turn + pose(time, at, [6, -2, 0])}deg`,
                scale: pose(time, at, [1.5, 0.95, 1]),
              }}
            >
              {question}
            </Ticket>
          );
        })}
      </div>
      <Ticket
        bot="support"
        style={{
          left: 90 / 2.4,
          top: pose(time, stop + 0.2, [-400, 200, 900, 1470, 1420, 1450]) / 2.4,
          width: 375,
          zoom: 2.4,
          rotate: `${pose(time, stop + 0.2, [-14, -10, -4, 6, 1, 4, 2, 3])}deg`,
          visibility: time >= stop + 0.2 ? undefined : "hidden",
        }}
      >
        Refund order 1042?
        <strong className="still">Still waiting.</strong>
      </Ticket>
      <Title
        time={time}
        top={120}
        size={150}
        lines={[
          { text: "You answer", scale: 1, at: start },
          { text: "a few.", scale: 1.6, at: start + 0.3 },
          { text: "You forget", scale: 1, at: second },
          { text: "the rest.", scale: 1.6, at: stop },
        ]}
      />
    </Scene>
  );
};

const Brand = ({ time }: SceneProps) => {
  const { start, join, word } = cues.brand;
  return (
    <Scene from={start} to={cues.list.start} time={time} color={YELLOW}>
      <Dots color={AMBER} from={[0.5, 1.2]} reach={0.95} />
      <div
        style={{
          position: "absolute",
          left: 130,
          top: 960,
          width: 820,
          visibility: time >= join - 0.25 ? undefined : "hidden",
        }}
      >
        <Logo time={time} join={join} word={word} />
      </div>
      <Line
        at={word + 0.3}
        time={time}
        style={{
          insetInline: 0,
          top: 1230,
          fontSize: 62,
          textAlign: "center",
        }}
      >
        One inbox for
        <br />
        everything they ask.
      </Line>
    </Scene>
  );
};

/** "One question at a time.": the list, one of its questions close up, and its answer. */
const List = ({ time }: SceneProps) => {
  const { start, second, hits, close } = cues.list;
  const [first = 0, last = 0] = hits;
  const [near = 0, far = 0] = close;
  const rise = easeOut(progress(time, start - 0.1, start + 0.6));
  const push =
    easeInOut(progress(time, near - 0.35, near + 0.15)) *
    (1 - easeInOut(progress(time, far - 0.2, far + 0.2)));
  // It looks at the question, and then at the answers.
  const answers = easeInOut(progress(time, far - 0.2, far + 0.25));
  const width = mix(748, 1000, push);
  return (
    <Scene from={start} to={cues.pile.start} time={time} color={YELLOW}>
      <Dots color={AMBER} from={[0.5, 1.2]} reach={0.95} />
      <MobilePhone
        clip="list"
        hits={[first, last]}
        time={time}
        x={MIDDLE}
        y={mix(640, 600, push) + (1 - rise) * 1800 - answers * 40}
        width={width}
        turn={mix(-10, -1.2, rise)}
      />
      <Title
        time={time}
        top={90}
        size={200}
        lines={[
          { text: "One question", scale: 0.92, at: start },
          { text: "at a time.", scale: 1.12, at: second },
        ]}
      />
    </Scene>
  );
};

/** "Just swipe.": three questions leave the pile, each with its answer. */
const Pile = ({ time }: SceneProps) => {
  const { start, second, hits } = cues.pile;
  const rise = easeOut(progress(time, start - 0.15, start + 0.5));
  const landed = lastOf(hits, time - 0.1);
  const kick = landed === undefined ? 0 : pose(time, landed + 0.1, [10, -6, 0]);
  return (
    <Scene from={start} to={cues.sweep.end} time={time} color={BLUE}>
      <Dots color={NAVY} from={[0.5, 1.2]} reach={0.95} />
      <MobilePhone
        clip="pile"
        hits={hits}
        time={time}
        x={MIDDLE + kick}
        y={640 + (1 - rise) * 1800}
        width={748}
        turn={mix(11, 1.2, rise)}
      />
      <Title
        time={time}
        top={70}
        size={250}
        color={YELLOW}
        lines={[
          { text: "Just", scale: 0.9, at: start },
          { text: "swipe.", scale: 1.3, at: second },
        ]}
      />
    </Scene>
  );
};

const ROW = 250;
/** How far one name turns the drum, in radians. */
const ARC = 0.72;
const EXPOSE_EVERY = 7;

const turnsAt = (time: number) => {
  const { gain, rate, headStart } = cues.back;
  const turned = gain * (Math.exp(rate * time) - 1) - headStart;
  return turned - 0.06 * Math.sin(turned * Math.PI * 2);
};

const Name = ({ index }: { index: number }) => {
  const platform = PLATFORMS[index % PLATFORMS.length];
  return platform ? (
    <div className="wheel-name" style={{ gap: 30, zoom: 0.62 }}>
      <i
        style={{ "--logo": `url(/logos/${platform.id}.svg)` } as CSSProperties}
      />
      <Headline
        time={0}
        size={Math.min(270, 2300 / platform.name.length)}
        style={{ position: "relative" }}
        lines={[{ text: platform.name, at: -2 }]}
      />
    </div>
  ) : null;
};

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
          <Name index={(row + PLATFORMS.length * 2) % PLATFORMS.length} />
        </div>
      );
    })}
  </div>
);

const ANSWERED: Bot = {
  sign: "Yes!",
  x: MIDDLE,
  ground: 2290,
  height: 1010,
  beat: HOP,
  late: 0,
  flipped: false,
};

/** "Straight back to the bot that asked." */
const Back = ({ time }: SceneProps) => {
  const { start, stop } = cues.back;
  const since = time - start;
  const stopped = time >= stop;
  const turned = turnsAt(since);
  const speed = turned - turnsAt(since - 1 / 60);
  const exposures = clamp(Math.ceil((speed * ROW) / EXPOSE_EVERY), 1, 90);
  const shake = stopped
    ? pose(time, stop, [16, -9, 5, 0])
    : speed * 5 * Math.sin(since * 190);
  return (
    <Scene
      from={cues.sweep.start}
      to={cues.away.start}
      time={time}
      color={YELLOW}
    >
      <Dots color={AMBER} from={[0.5, 1.2]} reach={0.95} />
      <Title
        time={time}
        top={190 + shake}
        size={250}
        lines={[
          { text: "Straight", scale: 1.08, at: -2 },
          { text: "back to", scale: 1, at: -2 },
        ]}
      />
      {stopped ? (
        <Title
          time={time}
          top={700 + shake + pose(time, stop, [90, -30, 11, 0])}
          size={250}
          lines={[
            { text: "the bot", scale: 1.15, at: -1 },
            { text: "that asked.", scale: 0.88, at: -1 },
          ]}
        />
      ) : (
        <div className="wheel" style={{ top: 760 + shake, height: 620 }}>
          {Array.from({ length: exposures }, (_, exposure) => (
            <Drum
              key={exposure}
              turned={turned - (speed * exposure) / exposures}
              light={Math.min(1, (1 + Math.min(speed, 1.2)) / exposures)}
            />
          ))}
          <div className="wheel-shade" />
        </div>
      )}
      <div
        className="fill"
        style={{
          visibility: time >= stop + 0.1 ? undefined : "hidden",
          translate: `0 ${pose(time, stop + 0.1, [1000, 320, -60, 20, 0])}px`,
        }}
      >
        <Protester bot={ANSWERED} time={time} />
      </div>
    </Scene>
  );
};

/** "Away? They still get an answer." */
const Away = ({ time }: SceneProps) => {
  const { start, second, ticks, stamp } = cues.away;
  const left = 3 - ticks.filter((at) => time >= at + 0.45).length;
  const over = time >= stamp;
  const step = Math.max(0, poseAt(time, start));
  return (
    <Scene from={start} to={cues.plug.start} time={time} color={INK}>
      <Dots color="#152fc4" from={[0.8, 1.1]} reach={1} />
      <Title
        time={time}
        top={130}
        size={190}
        color={YELLOW}
        lines={[
          { text: "Away?", scale: 1.75, at: start - 0.1 },
          { text: "They still get", scale: 0.8, at: second },
          { text: "an answer.", scale: 1.08, at: second + 0.25 },
        ]}
      />
      <div className="deadline" style={{ left: 42, top: 505, zoom: 1.95 }}>
        <Card variant="torn" data-torn="foot">
          <div style={{ paddingBottom: 14 }}>
            <p className="message-head">
              <span>ops</span>
              Restart the nightly backup?
            </p>
            <p className="away-row">Wait for me</p>
            <p className="away-row" style={{ fontWeight: 700 }}>
              Restart it
              <span className="applies">
                {over ? "Applied by default" : `Applies in 0:0${left}`}
              </span>
            </p>
          </div>
        </Card>
        <Stamp
          at={stamp}
          time={time}
          style={{
            position: "absolute",
            right: 34,
            bottom: 52,
            rotate: "-8deg",
          }}
        >
          Restart it
        </Stamp>
      </div>
      <img
        src="/illustrations/away.webp"
        alt=""
        style={{
          position: "absolute",
          width: 1130,
          left: -25,
          top: 1500,
          rotate: `${over ? [0.7, -0.7][step % 2] : 0}deg`,
        }}
      />
    </Scene>
  );
};

const INKS = ["outline", "solid", "yellow"] as const;
/** Where each stamp lands: its middle, its tilt and its size. */
const HITS: readonly (readonly [number, number, number, number])[] = [
  [300, 1010, -6, 1],
  [760, 2130, 5, 1],
  [780, 960, 7, 1.05],
  [290, 2050, -8, 1.05],
  [560, 1160, -4, 1.1],
  [820, 1900, 8, 1.1],
  [250, 1800, 9, 1.15],
  [800, 1330, -9, 1.15],
  [270, 1360, 6, 1.2],
  [620, 2230, -5, 1.2],
  [300, 760, -9, 1.2],
  [790, 700, 6, 1.25],
  [520, 1650, -7, 1.3],
  [360, 400, 7, 1.3],
  [700, 230, -6, 1.35],
  [540, 1480, 5, 1.6],
];

/** "Plugs into any agent": the switchboard, then every agent stamped over it. */
const Plug = ({ time }: SceneProps) => {
  const { start, stamps } = cues.plug;
  const last = lastOf(stamps, time + 0.06);
  const target = last === undefined ? undefined : HITS[stamps.indexOf(last)];
  const hit = lastOf(stamps, time);
  const shake = hit === undefined ? 0 : pose(time, hit, [11, -6, 0]);
  return (
    <Scene from={start} to={cues.end.start} time={time} color={PAPER}>
      <Dots color={SAND} from={[0, 0]} reach={0.9} />
      <div className="fill" style={{ translate: `${-shake}px ${shake}px` }}>
        <Title
          time={time}
          top={190}
          size={215}
          lines={[
            { text: "Plugs into", scale: 1, at: start - 0.1 },
            { text: "any agent", scale: 1.15, at: start + 0.1 },
          ]}
        />
        <Line
          at={start + 0.35}
          time={time}
          style={{
            insetInline: 0,
            top: 700,
            fontSize: 62,
            textAlign: "center",
          }}
        >
          that speaks MCP.
        </Line>
        <Loop
          loop={PLUG_IN_LOOP}
          ratio={1.5}
          time={time - start}
          style={{ width: 1180, left: -50, top: 1130 }}
        />
        {HITS.map(([x, y, turn, size], index) => {
          const at = stamps[index] ?? 0;
          const platform = PLATFORMS[index % PLATFORMS.length];
          return platform ? (
            <div
              key={`${x}-${y}`}
              className={`brand-stamp ${INKS[(index * 2) % INKS.length]}`}
              style={{
                left: x,
                top: y,
                fontSize: 74 * size,
                rotate: `${turn}deg`,
                scale: pose(time, at, [1.5, 0.93, 1.04, 1]),
                visibility: time >= at ? undefined : "hidden",
              }}
            >
              <i
                style={
                  {
                    "--logo": `url(/logos/${platform.id}.svg)`,
                  } as CSSProperties
                }
              />
              <Headline
                time={0}
                size={74 * size}
                style={{ position: "relative" }}
                lines={[{ text: platform.name, at: -2 }]}
              />
            </div>
          ) : null;
        })}
        {target && last !== undefined ? (
          <img
            src="/illustrations/stamp.webp"
            alt=""
            style={{
              position: "absolute",
              width: 210,
              left: target[0] - 40,
              top:
                target[1] -
                360 +
                pose(time, last - 0.06, [-90, 0, 0, -70, -110]),
              rotate: `${pose(time, last - 0.06, [-10, 0, 3, 8, 4])}deg`,
            }}
          />
        ) : null}
      </div>
    </Scene>
  );
};

/** "Don't leave your bots on read.": the robot sweeps it away, and comes back to sit on the name. */
const End = ({ time }: SceneProps) => {
  const { start, fly, card, word } = cues.end;
  const cross = progress(time, fly, card + 0.05);
  const land = easeOut(progress(time, word, word + 0.8));
  const flying = time < word;
  const bot = flying
    ? {
        x: mix(-900, WIDTH + 60, cross),
        y: 700 - Math.sin(cross * Math.PI) * 90,
      }
    : { x: mix(WIDTH + 40, 290, land), y: mix(-300, 480, land) };
  const swept = clamp((bot.x + 390) / WIDTH) * 100;
  return (
    <Scene from={start} to={cues.duration + 1} time={time} color={YELLOW}>
      <Dots color={AMBER} from={[0.5, 1.2]} reach={0.95} />
      <div
        className="fill"
        style={{
          clipPath: flying ? `inset(0 0 0 ${swept}%)` : "inset(100%)",
        }}
      >
        <Title
          time={time}
          top={590}
          size={270}
          lines={[
            { text: "Don’t leave", scale: 0.8, at: start - 0.05 },
            { text: "your bots", scale: 0.94, at: start + 0.3 },
            { text: "on read.", scale: 1.15, at: start + 0.6 },
          ]}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: 130,
          top: 1010,
          width: 820,
          visibility: time >= card - 0.25 ? undefined : "hidden",
        }}
      >
        <Logo time={time} join={card} word={word} />
      </div>
      <Line
        at={word + 0.35}
        time={time}
        style={{
          insetInline: 0,
          top: 1290,
          fontSize: 58,
          textAlign: "center",
        }}
      >
        Free and open source.
        <br />
        Sign in to start.
      </Line>
      <Line
        at={word + 0.5}
        time={time}
        style={{
          insetInline: 0,
          top: 2262,
          fontSize: 22,
          fontWeight: 500,
          letterSpacing: "0",
          textAlign: "center",
        }}
      >
        <span style={{ opacity: 0.55 }}>
          Music: “Fork and Spoon” by Kevin MacLeod (incompetech.com), CC BY 4.0,
          edited
        </span>
      </Line>
      <Loop
        loop={ACCENT_BOT_LOOP}
        ratio={1}
        time={time - start}
        style={{
          width: flying ? 860 : 500,
          left: bot.x,
          top: bot.y,
          rotate: `${flying ? 7 : mix(-12, 0, land)}deg`,
          visibility: time >= fly ? undefined : "hidden",
        }}
      />
    </Scene>
  );
};

const WIPES: readonly Wipe[] = [
  { at: cues.flood.start, color: "#f9f7ee" },
  { at: cues.brand.start, color: "#ffde09" },
  { at: cues.pile.start, color: "#152fc4" },
  { at: cues.away.start, color: "#000000" },
  { at: cues.plug.start, color: "#f9f7ee" },
  { at: cues.end.start, color: "#ffde09" },
];

export const MobileFilm = ({ time }: SceneProps) => (
  <main className="film">
    <StampInk />
    <Hook time={time} />
    <Flood time={time} />
    <Lost time={time} />
    <Brand time={time} />
    <List time={time} />
    <Pile time={time} />
    <Squeegee time={time} from={cues.sweep.start} to={cues.sweep.end}>
      <Back time={time} />
    </Squeegee>
    <Away time={time} />
    <Plug time={time} />
    <End time={time} />
    <Wipes time={time} wipes={WIPES} />
  </main>
);
