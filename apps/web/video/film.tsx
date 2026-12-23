import { MARK_PATH } from "@rebots/client/mark-path";
import {
  WORDMARK_LETTERS,
  WORDMARK_MARK,
  WORDMARK_VIEW_BOX,
} from "@rebots/client/wordmark-path";
import { Card } from "@rebots/ui/components/card";
import type { CSSProperties, ReactNode } from "react";

import { ACCENT_BOT_LOOP } from "@/components/landing/accent-bot-motion";
import { PLUG_IN_LOOP } from "@/components/landing/plug-in-motion";

import { Breath } from "./breath";
import cues, { PHONE, SWEEP } from "./cues";
import { Inbox } from "./inbox";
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
import { Phone } from "./phone";
import { Dots, Headline, Line, Loop, Ticket, WIDTH, Wipes } from "./pieces";
import type { Wipe } from "./pieces";
import { Protest } from "./protest";
import { Squeegee } from "./squeegee";
import { Stamps } from "./stamps";
import { Wheel } from "./wheel";

const YELLOW = "var(--brand)";
const PAPER = "var(--paper)";
const INK = "var(--ink)";
/** The yellow of the dots printed on yellow. */
const AMBER = "#f6c800";
const SAND = "#efe9d3";

export const Scene = ({
  from,
  to,
  time,
  color,
  children,
}: {
  from: number;
  to: number;
  time: number;
  color: string;
  children: ReactNode;
}) => (
  // Hidden, not unmounted: its drawings are then decoded before their first frame.
  <section
    className="scene"
    style={{
      background: color,
      visibility: time >= from && time < to ? "visible" : "hidden",
    }}
  >
    {children}
  </section>
);

export interface SceneProps {
  time: number;
}

const Hook = ({ time }: SceneProps) => (
  <Scene
    from={cues.hook.start}
    to={cues.flood.start}
    time={time}
    color={YELLOW}
  >
    <Protest time={time} />
  </Scene>
);

export const FLOOD: readonly (readonly [
  string,
  string,
  number,
  number,
  number,
])[] = [
  ["support", "Refund order 4821?", 60, 60, -6],
  ["seo", "Publish the 12 rewritten titles?", 1290, 640, 5],
  ["chief", "Launch on the 14th or the 21st?", 1240, 70, 4],
  ["ads", "Pause the X ads campaign?", 90, 760, -3],
  ["dev", "Merge the login fix?", 660, 20, 3],
  ["sales", "Send Northwind the kickoff email?", 690, 800, -5],
  ["ops", "Restart the nightly backup?", -120, 400, 7],
  ["finance", "Pay this invoice today?", 1460, 350, -7],
  ["social", "Post the thread now?", 330, 210, 8],
  ["hiring", "Book the second interview?", 1010, 270, -8],
  ["travel", "Take the 7:40 train?", 420, 640, -9],
  ["legal", "Accept their new terms?", 1010, 610, 7],
  ["design", "Blue button or yellow?", 640, 420, -4],
  ["data", "Drop the old table?", 40, 220, -10],
  ["press", "Reply to the journalist?", 1330, 210, 9],
  ["dev", "Upgrade the database tonight?", 260, 450, 5],
  ["chief", "Move the demo to Friday?", 1000, 440, 3],
  ["support", "Is this one urgent?", 660, 560, -7],
];

const Flood = ({ time }: SceneProps) => {
  const { start, tickets } = cues.flood;
  const landed = lastOf(tickets, time);
  const shake = landed === undefined ? 0 : pose(time, landed, [7, -4, 0]);
  return (
    <Scene from={start} to={cues.lost.start} time={time} color={PAPER}>
      <Dots color={SAND} from={[1, 1]} reach={0.8} />
      <div className="fill" style={{ translate: `${shake}px ${shake}px` }}>
        <Headline
          centred
          time={time}
          size={330}
          style={{ top: 190 }}
          lines={[
            { text: "Lots", scale: 1.25, at: start },
            { text: "of them.", scale: 1, at: start + 0.17 },
          ]}
        />
        {FLOOD.map(([bot, question, x, y, turn], index) => {
          const at = tickets[index] ?? 0;
          return (
            <Ticket
              key={question}
              bot={bot}
              style={{
                left: x / 1.7,
                top: y / 1.7,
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
    </Scene>
  );
};

export const Stamp = ({
  at,
  time,
  children,
  style,
}: {
  at: number;
  time: number;
  children: ReactNode;
  style?: CSSProperties;
}) => (
  <span
    className="stamp-mark"
    style={{
      visibility: time >= at ? undefined : "hidden",
      scale: pose(time, at, [1.35, 0.96, 1.03, 1]),
      ...style,
    }}
  >
    {children}
  </span>
);

// The robot answers four. The six questions of the inbox all go by unanswered, and the
// refund, the third to arrive, is the one it then opens on.
export const FEED: readonly (readonly [string, string])[] = [
  ["travel", "Take the 7:40 train?"],
  ["hiring", "Book the interview?"],
  ["support", "Refund order 4821?"],
  ["legal", "Accept their terms?"],
  ["ads", "Pause the X ads?"],
  ["finance", "Pay this invoice?"],
  ["chief", "The 14th or the 21st?"],
  ["dev", "Merge the login fix?"],
  ["seo", "Publish the 12 titles?"],
  ["sales", "Send the kickoff email?"],
  ["press", "Reply to the journalist?"],
  ["data", "Drop the old table?"],
  ["social", "Post the thread now?"],
  ["design", "Blue button or yellow?"],
  ["ops", "Restart the backup?"],
  ["chief", "Move the demo to Friday?"],
  ["finance", "Renew the domain?"],
  ["legal", "Sign the new lease?"],
  ["hiring", "Send her the offer?"],
];
const PILED = [
  ["dev", "Upgrade the database?"],
  ["social", "Delete that comment?"],
  ["sales", "Give them 10% off?"],
  ["press", "Is this quote fine?"],
  ["travel", "Window or aisle?"],
  ["design", "Ship the new logo?"],
  ["support", "Is this one urgent?"],
  ["data", "Share the report?"],
  ["ops", "Add a second server?"],
] as const;
const PILE: readonly (readonly [number, number, number])[] = [
  [900, 120, -8],
  [1180, 700, 6],
  [860, 520, 9],
  [1230, 300, -5],
  [940, 840, -10],
  [1200, 60, 8],
  [880, 330, -6],
  [1160, 500, 5],
  [980, 660, -3],
];
const FEED_LEFT = 1060;
const FEED_FOOT = 860;
const FEED_GAP = 178;

/** Every new question pushes the others up, as in a chat. */
const feedTop = (index: number, time: number) => {
  let pushed = 0;
  for (const at of cues.lost.arrivals) {
    pushed += time >= at ? pose(time, at, [0.55, 1.08, 1]) : 0;
  }
  return FEED_FOOT - FEED_GAP * (pushed - index - 1);
};

const Lost = ({ time }: SceneProps) => {
  const { start, arrivals, stamped, piled, second, stop } = cues.lost;
  const running = Math.min(time, stop - 0.001);
  const [target = 0, hit = 0] =
    stamped[
      Math.max(0, stamped.filter(([, at = 0]) => time >= at - 0.25).length - 1)
    ] ?? [];
  // It lifts, comes down on the beat, and hops back up.
  const lift = pose(time, hit - 0.25, [-60, -100, -70, 0, 0, -44, -60, -52]);
  // When the music stops, everything drops out of the frame, a few poses apart.
  const drop = (index: number) =>
    Math.max(0, poseAt(time, stop) - (index % 3)) ** 2 * 34;
  const swept = pose(time, hit + 0.2, [0, 10, 24, 38]);
  return (
    <Scene from={start} to={cues.brand.start} time={time} color={PAPER}>
      <Dots color={SAND} from={[0, 1]} reach={0.8} />
      {arrivals.map((arrival, index) => {
        const [bot, question] = FEED[index] ?? ["", ""];
        const answered = stamped.find(([ticket]) => ticket === index)?.[1];
        return (
          <Ticket
            key={arrival}
            bot={bot}
            dot={answered === undefined || time < answered}
            style={{
              left: FEED_LEFT / 1.7,
              top: (feedTop(index, running) + drop(index)) / 1.7,
              width: 440,
              rotate: `${[-2, 1.5, -1, 2.5][index % 4]}deg`,
              visibility: time >= arrival ? undefined : "hidden",
            }}
          >
            {question}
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
          width: 158,
          left: FEED_LEFT + 575,
          top: feedTop(target, running) - 190 + lift * 1.7,
          rotate: `${target === stamped.at(-1)?.[0] ? swept : 0}deg`,
          visibility:
            time >= (stamped[0]?.[1] ?? 0) - 0.25 && time < stop
              ? undefined
              : "hidden",
        }}
      />
      {PILE.map(([x, y, turn], index) => {
        const at = piled[index] ?? 0;
        const [bot, question] = PILED[index] ?? ["", ""];
        return (
          <Ticket
            key={`${x}-${y}`}
            bot={bot}
            style={{
              left: x / 1.7,
              top: (y + drop(index)) / 1.7,
              width: 400,
              visibility: time >= at ? undefined : "hidden",
              rotate: `${turn + pose(time, at, [6, -2, 0])}deg`,
              scale: pose(time, at, [1.5, 0.95, 1]),
            }}
          >
            {question}
          </Ticket>
        );
      })}
      <Ticket
        bot="support"
        style={{
          left: 990 / 2.3,
          top: pose(time, stop + 0.25, [-400, -160, 190, 410, 375, 400]) / 2.3,
          width: 375,
          zoom: 2.3,
          transformOrigin: "10% 0",
          rotate: `${pose(time, stop + 0.25, [-14, -10, -4, 6, 1, 4, 2, 3])}deg`,
          visibility: time >= stop + 0.25 ? undefined : "hidden",
        }}
      >
        Refund order 4821?
        <strong className="still">Still waiting.</strong>
      </Ticket>
      <Headline
        time={time}
        size={150}
        style={{ left: 110, top: 210 }}
        lines={[
          { text: "You answer", scale: 1, at: start },
          { text: "a few.", scale: 1.5, at: start + 0.35 },
        ]}
      />
      <Headline
        time={time}
        size={150}
        style={{ left: 110, top: 610 }}
        lines={[
          { text: "You forget", scale: 1, at: second },
          { text: "the rest.", scale: 1.5, at: stop },
        ]}
      />
    </Scene>
  );
};

/** The two drops of the colon come together, then the name opens around them. */
export const Logo = ({
  time,
  join,
  word,
}: SceneProps & { join: number; word: number }) => {
  const apart = pose(time, join - 0.25, [9, 6, 3, 0]);
  const open = easeOut(progress(time, word, word + 0.4));
  return (
    <svg
      viewBox={WORDMARK_VIEW_BOX}
      fill="currentColor"
      style={{ display: "block", width: "100%", overflow: "visible" }}
    >
      <g
        style={{
          clipPath: `inset(-20% ${mix(56, -5, open)}% -20% ${mix(26, -5, open)}%)`,
          transformBox: "fill-box",
        }}
      >
        <path d={WORDMARK_LETTERS} opacity={open ? 1 : 0} />
      </g>
      <g transform={WORDMARK_MARK}>
        {apart ? (
          <>
            <circle cx="16" cy={6.7 - apart} r="5.5" />
            <circle cx="16" cy={25.3 + apart} r="5.5" />
          </>
        ) : (
          <path
            d={MARK_PATH}
            style={{
              transformOrigin: "16px 16px",
              scale: pose(time, join, [
                "1.18 0.84",
                "0.93 1.08",
                "1.03 0.98",
                "1",
              ]),
            }}
          />
        )}
      </g>
    </svg>
  );
};

interface Shot {
  at: number;
  /** The point of the window, in its own pixels, that is held at `on`. */
  look: readonly [number, number];
  on: readonly [number, number];
  zoom: number;
}

const { demo } = cues;
const CENTRE = [960, 540] as const;
const SHOTS: readonly [Shot, ...Shot[]] = [
  { at: demo.start, look: [498, 282], on: CENTRE, zoom: 1.7 },
  { at: demo.read - 0.5, look: [498, 282], on: CENTRE, zoom: 1.76 },
  { at: demo.read + 0.35, look: [756, 282], on: [1410, 540], zoom: 1.86 },
  { at: demo.press + 1.6, look: [756, 282], on: [1410, 540], zoom: 1.9 },
  { at: demo.press + 2.25, look: [498, 282], on: CENTRE, zoom: 1.72 },
  { at: demo.say - 0.4, look: [498, 282], on: CENTRE, zoom: 1.78 },
  { at: demo.say + 0.25, look: [756, 460], on: [1300, 690], zoom: 2.5 },
  { at: demo.send, look: [756, 460], on: [1300, 690], zoom: 2.56 },
];

const cameraAt = (time: number) => {
  const next = SHOTS.findIndex(({ at }) => at > time);
  const to = SHOTS[next === -1 ? SHOTS.length - 1 : next] ?? SHOTS[0];
  const from = next === -1 ? to : (SHOTS[next - 1] ?? SHOTS[0]);
  const amount = to === from ? 1 : progress(time, from.at, to.at);
  // A slow push between two like shots, a swing between two different ones.
  const eased = to.at - from.at > 0.9 ? amount : easeInOut(amount);
  const at = (a: number, b: number) => mix(a, b, eased);
  const zoom = at(from.zoom, to.zoom);
  return {
    zoom,
    x: at(from.on[0], to.on[0]) - at(from.look[0], to.look[0]) * zoom,
    y: at(from.on[1], to.on[1]) - at(from.look[1], to.look[1]) * zoom,
  };
};

/** Where the sidebar draws the wordmark, in the window's own pixels. */
const SIDEBAR_LOGO = { x: 18, y: 26.5, width: 66 };
const BIG_LOGO = { x: 460, y: 330, width: 1000 };

const TEETH = Array.from({ length: 41 }, (_, index) => {
  const y = (index / 40) * 100;
  return `${index % 2 ? "100%" : "calc(100% - 24px)"} ${y}%`;
}).join(", ");

/** A torn sheet of yellow paper pushed in over the list, with the caption on it. */
const Slip = ({
  time,
  from,
  to,
  width,
  children,
}: {
  time: number;
  from: number;
  to: number;
  width: number;
  children: ReactNode;
}) => {
  const out =
    time < (from + to) / 2
      ? 1 - easeOut(progress(time, from, from + 0.45))
      : easeInOut(progress(time, to - 0.4, to));
  return (
    <div
      className="slip"
      style={{
        width: width + 20,
        translate: `${-out * (width + 60)}px 0`,
        visibility: time >= from && time < to ? undefined : "hidden",
      }}
    >
      <i style={{ clipPath: `polygon(0 0, ${TEETH}, 0 100%)` }} />
      <div className="fill" style={{ overflow: "visible", left: 20, top: 20 }}>
        {children}
      </div>
    </div>
  );
};

/** The key of the hero's drawing, cut out of it, squashed when it is pressed. */
const Key = ({
  time,
  presses,
  style,
}: {
  time: number;
  presses: readonly number[];
  style: CSSProperties;
}) => {
  const last = lastOf(presses, time + 0.09);
  const squash =
    last === undefined
      ? "1"
      : pose(time, last - 0.09, ["1.05 0.86", "1.09 0.74", "0.96 1.06", "1"]);
  return (
    <div className="key" style={{ scale: squash, ...style }}>
      <img src="/illustrations/hero-scene.webp" alt="" />
    </div>
  );
};

/** The Send button on screen, as the camera leaves it. */
const SEND = { left: 1645, top: 784, width: 154, height: 82 };

/** Pressed, the button swells until its yellow is all there is. */
const Swell = ({ time }: SceneProps) => {
  const from = demo.send + 0.1;
  if (time < from) {
    return null;
  }
  const amount = progress(time, from, cues.breath.start - 0.03) ** 2.6;
  const height = mix(SEND.height, 1500, amount);
  return (
    <div
      className="swell"
      style={{
        left: mix(SEND.left, -240, amount),
        top: mix(SEND.top, -210, amount),
        width: mix(SEND.width, 2400, amount),
        height,
        borderWidth: mix(3, 26, amount),
        borderRadius: mix(20, 150, amount),
        fontSize: height * 0.46,
      }}
    >
      <span style={{ opacity: 1 - progress(amount, 0.25, 0.8) }}>Send</span>
    </div>
  );
};

const Demo = ({ time }: SceneProps) => {
  const { brand } = cues;
  const camera = cameraAt(time);
  const rise = 1 - easeOut(progress(time, demo.start - 0.1, demo.start + 0.7));
  const y = camera.y + rise * 1150;
  const shrink = easeInOut(progress(time, demo.start - 0.2, demo.start + 0.6));
  const logo = {
    x: mix(BIG_LOGO.x, camera.x + SIDEBAR_LOGO.x * camera.zoom, shrink),
    y: mix(BIG_LOGO.y, y + SIDEBAR_LOGO.y * camera.zoom, shrink),
    width: mix(BIG_LOGO.width, SIDEBAR_LOGO.width * camera.zoom, shrink),
  };
  const quick = demo.answers.slice(1);
  return (
    <Scene
      from={brand.start}
      to={SWEEP?.end ?? cues.breath.start}
      time={time}
      color={YELLOW}
    >
      <Dots color={AMBER} from={[1, 1]} reach={0.8} />
      <Line
        at={brand.word + 0.25}
        time={time}
        style={{
          insetInline: 0,
          top: 640,
          fontSize: 62,
          textAlign: "center",
          ...(time > demo.start - 0.25 && {
            opacity: 1 - progress(time, demo.start - 0.25, demo.start),
          }),
        }}
      >
        One inbox for everything they ask.
      </Line>
      <div
        className={shrink < 1 ? "window unbranded" : "window"}
        style={{
          transform: `translate(${camera.x}px, ${y}px) scale(${camera.zoom})`,
        }}
      >
        <Inbox time={time} />
      </div>
      {shrink < 1 ? (
        <div
          style={{
            position: "absolute",
            left: logo.x,
            top: logo.y,
            width: logo.width,
            visibility: time >= brand.join - 0.25 ? undefined : "hidden",
          }}
        >
          <Logo time={time} join={brand.join} word={brand.word} />
        </div>
      ) : null}
      <Slip
        time={time}
        from={demo.read - 0.15}
        to={demo.press + 2.05}
        width={962}
      >
        <Headline
          time={time < demo.press ? time : -1}
          size={185}
          style={{ left: 90, top: 270 }}
          lines={[
            { text: "One", scale: 1.5, at: demo.read + 0.1 },
            { text: "question", scale: 1, at: demo.read + 0.2 },
            { text: "at a time.", scale: 1, at: demo.read + 0.45 },
          ]}
        />
        <Headline
          time={time}
          size={185}
          style={{ left: 90, top: 130 }}
          lines={[
            { text: "Answer", scale: 1, at: demo.press },
            { text: "with 1 key.", scale: 1, at: demo.press + 0.2 },
          ]}
        />
        <Key
          time={time}
          presses={demo.answers.slice(0, 1)}
          style={{
            left: 200,
            top: 540,
            zoom: 1,
            visibility: time >= demo.press + 0.25 ? undefined : "hidden",
          }}
        />
      </Slip>
      <Key
        time={time}
        presses={quick}
        style={{
          left: 560,
          top: 630,
          visibility:
            time >= demo.press + 2.25 && time < demo.say - 0.3
              ? undefined
              : "hidden",
        }}
      />
      <Slip
        time={time}
        from={demo.say - 0.15}
        to={cues.breath.start + 1}
        width={688}
      >
        <Headline
          time={time}
          size={176}
          style={{ left: 80, top: 340 }}
          lines={[
            { text: "Or just", scale: 0.85, at: demo.say },
            { text: "say it.", scale: 1.15, at: demo.say + 0.2 },
          ]}
        />
      </Slip>
      {SWEEP ? null : <Swell time={time} />}
    </Scene>
  );
};

const Pause = ({ time }: SceneProps) => (
  <Scene
    from={cues.breath.start}
    to={cues.back.start}
    time={time}
    color={PAPER}
  >
    <Dots color={SAND} from={[0.5, 1.2]} reach={0.9} />
    <Breath time={time} />
    {/* The flat yellow of the button turns into the dots of the key. */}
    <div
      className="fill"
      style={{
        background: YELLOW,
        opacity:
          1 - progress(time, cues.breath.start, cues.breath.start + 0.15),
      }}
    />
  </Scene>
);

const Back = ({ time }: SceneProps) => {
  const { start } = cues.back;
  const wheel = (
    <Scene
      from={SWEEP?.start ?? start}
      to={PHONE?.start ?? cues.away.start}
      time={time}
      color={YELLOW}
    >
      <Wheel time={time - start} />
    </Scene>
  );
  return SWEEP ? (
    <Squeegee time={time} from={SWEEP.start} to={SWEEP.end}>
      {wheel}
    </Squeegee>
  ) : (
    wheel
  );
};

const Pocket = ({ time }: SceneProps) =>
  PHONE ? (
    <Scene
      from={PHONE.start}
      to={cues.away.start}
      time={time}
      color="var(--riso-blue)"
    >
      <Dots color="#0b1f94" from={[0.5, 1.2]} reach={0.95} />
      <Phone time={time} {...PHONE} />
    </Scene>
  ) : null;

const AWAY_ROW = "away-row";

const Away = ({ time }: SceneProps) => {
  const { start, second, ticks, stamp } = cues.away;
  const left = 3 - ticks.filter((at) => time >= at + 0.5).length;
  const over = time >= stamp;
  const step = Math.max(0, poseAt(time, start));
  return (
    <Scene from={start} to={cues.plug.start} time={time} color={INK}>
      <Dots color="#152fc4" from={[1, 1]} reach={0.95} />
      <Headline
        time={time}
        size={170}
        style={{ left: 100, top: 230, color: YELLOW }}
        lines={[
          { text: "Away?", scale: 1.7, at: start },
          { text: "They still get", scale: 0.8, at: second },
          { text: "an answer.", scale: 1, at: second + 0.25 },
        ]}
      />
      <Line
        at={second + 0.7}
        time={time}
        style={{ left: 104, top: 800, color: PAPER }}
      >
        Your default applies on time.
      </Line>
      <div className="deadline">
        <Card variant="torn" data-torn="foot">
          <div style={{ paddingBottom: 14 }}>
            <p className="message-head">
              <span>ops</span>
              Restart the nightly backup?
            </p>
            <p className={AWAY_ROW}>Wait for me</p>
            <p className={AWAY_ROW} style={{ fontWeight: 700 }}>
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
          width: 960,
          left: 890,
          top: 420,
          rotate: `${over ? [0.7, -0.7][step % 2] : 0}deg`,
        }}
      />
    </Scene>
  );
};

const Plug = ({ time }: SceneProps) => {
  const { start, stamps } = cues.plug;
  const hit = lastOf(stamps, time);
  const shake = hit === undefined ? 0 : pose(time, hit, [9, -5, 0]);
  return (
    <Scene from={start} to={cues.end.start} time={time} color={PAPER}>
      <Dots color={SAND} from={[0, 0]} reach={0.8} />
      <div className="fill" style={{ translate: `${-shake}px ${shake}px` }}>
        <Headline
          time={time}
          size={160}
          style={{ left: 90, top: 330 }}
          lines={[
            { text: "Plugs into", scale: 1, at: start },
            { text: "any agent", scale: 1.25, at: start + 0.2 },
          ]}
        />
        <Line
          at={start + 0.45}
          time={time}
          style={{ left: 94, top: 710, fontSize: 56 }}
        >
          that speaks MCP.
        </Line>
        <Loop
          loop={PLUG_IN_LOOP}
          ratio={1.5}
          time={time - start}
          style={{ width: 1040, left: 860, top: 195 }}
        />
        <Stamps time={time} />
      </div>
    </Scene>
  );
};

const End = ({ time }: SceneProps) => {
  const { start, fly, card, word } = cues.end;
  // It crosses the frame and takes the headline with it, then comes back to sit on the name.
  const cross = progress(time, fly, card + 0.05);
  const land = easeOut(progress(time, word, word + 0.9));
  const flying = time < word;
  const bot = flying
    ? { x: mix(-760, 2000, cross), y: 200 - Math.sin(cross * Math.PI) * 60 }
    : { x: mix(1980, 735, land), y: mix(-260, -8, land) };
  const swept = clamp((bot.x + 330) / WIDTH) * 100;
  return (
    <Scene from={start} to={cues.duration + 1} time={time} color={YELLOW}>
      <Dots color={AMBER} from={[0.5, 1.25]} reach={0.9} />
      <div
        className="fill"
        style={{
          clipPath: flying ? `inset(0 0 0 ${swept}%)` : "inset(100%)",
        }}
      >
        <Headline
          centred
          time={time}
          size={290}
          style={{ top: 110 }}
          lines={[
            { text: "Don’t leave", scale: 0.72, at: start },
            { text: "your bots", scale: 1.2, at: start + 0.4 },
            { text: "on read.", scale: 1.2, at: start + 0.8 },
          ]}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: 460,
          top: 440,
          width: 1000,
          visibility: time >= card - 0.25 ? undefined : "hidden",
        }}
      >
        <Logo time={time} join={card} word={word} />
      </div>
      <Line
        at={word + 0.4}
        time={time}
        style={{ insetInline: 0, top: 712, textAlign: "center" }}
      >
        <span className="address">rebots.app</span>
      </Line>
      <Line
        at={word + 0.65}
        time={time}
        style={{
          insetInline: 0,
          top: 866,
          fontSize: 38,
          fontWeight: 500,
          textAlign: "center",
        }}
      >
        {PHONE
          ? "macOS, Windows, Linux, iOS, Android"
          : "macOS, Windows, Linux and any browser."}
        <br />
        {PHONE ? "and any browser." : "iOS and Android coming soon."}
      </Line>
      {/* The song's license asks for it, and here it goes wherever the film goes. */}
      <Line
        at={word + 0.65}
        time={time}
        style={{
          insetInline: 0,
          top: 1034,
          fontSize: 18,
          fontWeight: 500,
          letterSpacing: "0",
          textAlign: "center",
        }}
      >
        <span style={{ opacity: 0.5 }}>
          Music: “Fork and Spoon” by Kevin MacLeod (incompetech.com), CC BY 4.0,
          edited
        </span>
      </Line>
      <Loop
        loop={ACCENT_BOT_LOOP}
        ratio={1}
        time={time - start}
        style={{
          width: flying ? 760 : 450,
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
  ...(SWEEP ? [] : [{ at: cues.back.start, color: "#ffde09" }]),
  ...(PHONE ? [{ at: PHONE.start, color: "#152fc4" }] : []),
  { at: cues.away.start, color: "#000000" },
  { at: cues.plug.start, color: "#f9f7ee" },
  { at: cues.end.start, color: "#ffde09" },
];

/** Roughens a stamped mark, as in the landing's torn ticket. */
export const StampInk = () => (
  <svg aria-hidden width="0" height="0" style={{ position: "absolute" }}>
    <filter id="stamp-ink">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" />
      <feDisplacementMap in="SourceGraphic" scale="1.6" result="rough" />
      <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="2" />
      <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -8 5.7" />
      <feComposite in="rough" operator="in" />
    </filter>
  </svg>
);

export const Film = ({ time }: SceneProps) => (
  <main className="film">
    <StampInk />
    <Hook time={time} />
    <Flood time={time} />
    <Lost time={time} />
    <Demo time={time} />
    {SWEEP ? null : <Pause time={time} />}
    <Back time={time} />
    <Pocket time={time} />
    <Away time={time} />
    <Plug time={time} />
    <End time={time} />
    <Wipes time={time} wipes={WIPES} />
  </main>
);
