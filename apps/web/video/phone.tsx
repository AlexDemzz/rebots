import { MARK_PATH } from "@rebots/client/mark-path";
import {
  InboxIcon,
  LayersIcon,
  ListFilterIcon,
  MoonIcon,
  PencilIcon,
  SettingsIcon,
  SignalIcon,
  WifiIcon,
} from "lucide-react";
import type { CSSProperties } from "react";

import hand from "../illustrations/video/phone/hand.png";
import { clamp, easeInOut, easeOut, mix, progress } from "./motion";
import { HEIGHT, Headline, WIDTH } from "./pieces";

// Everything on the phone is in points, on an iPhone 402 by 874. The sizes, the limits of a swipe
// and the words are those of apps/mobile/src/deck: change them there first.
const SCREEN = { width: 402, height: 874 };
const CARD = { left: 16, top: 216, width: 370, height: 483 };
const COMMIT_AT = SCREEN.width * 0.36;
const TILT_DEGREES = 7;
const BEHIND_SCALE = 0.05;
const BEHIND_DROP = 11;

interface Ask {
  bot: string;
  source: string;
  logo: string;
  age: string;
  title: string;
  body: string;
  stats: readonly (readonly [string, string])[];
  other: string;
  /** The answer the bot suggests: the one a swipe to the right gives. */
  suggested: string;
}

const ASKS: readonly Ask[] = [
  {
    bot: "travel",
    source: "Dots",
    logo: "openai",
    age: "2h",
    title: "Take the 7:40 train?",
    body: "The 8:10 is sold out. This one gets you there 20 minutes before the meeting.",
    stats: [
      ["Leaves", "7:40"],
      ["Arrives", "9:40"],
      ["Price", "$48"],
      ["Seats left", "6"],
    ],
    other: "Find another",
    suggested: "Book it",
  },
  {
    bot: "hiring",
    source: "Grok Bot",
    logo: "grok",
    age: "24m",
    title: "Book the second interview?",
    body: "The first call went well, and you are both free on Thursday at 10.",
    stats: [
      ["First call", "4.5 of 5"],
      ["Portfolio", "5 of 5"],
      ["Still in the race", "3"],
      ["Could start", "Jan 12"],
    ],
    other: "Not yet",
    suggested: "Book Thursday",
  },
  {
    bot: "finance",
    source: "Muse",
    logo: "muse",
    age: "6m",
    title: "Pay this invoice today?",
    body: "It matches the order you approved, and it is due tomorrow.",
    stats: [
      ["Total", "$1,240"],
      ["Due", "Tomorrow"],
      ["Order", "$1,240"],
      ["Paid so far", "$0"],
    ],
    other: "Hold it",
    suggested: "Pay it",
  },
];

/** How long the finger holds a card before it lets go, and how long the card takes to leave. */
const DRAG = 0.42;
const LEAVE = 0.26;
const HELD_TO = 196;
const GONE = SCREEN.width * 1.25;

/** How far a card let go at `at` has been moved, in points. */
const dragged = (time: number, at: number) =>
  time < at
    ? HELD_TO * easeInOut(progress(time, at - DRAG, at))
    : mix(HELD_TO, GONE, 1 - (1 - progress(time, at, at + LEAVE)) ** 2);

const answeredAt = (at: number) => at + LEAVE * 0.42;

const Card = ({ ask, depth, x }: { ask: Ask; depth: number; x: number }) => {
  const out = Math.min(1, x / COMMIT_AT);
  const place = depth === 0 ? 0 : depth - out;
  const mine = depth === 0 ? x : 0;
  return (
    <div
      className="phone-card"
      style={{
        ...CARD,
        zIndex: 3 - depth,
        transform: `translate(${mine}px, ${place * BEHIND_DROP - mine * 0.05}px) rotate(${(mine / SCREEN.width) * TILT_DEGREES}deg) scale(${1 - place * BEHIND_SCALE})`,
      }}
    >
      <header>
        <i
          className="phone-tile"
          style={{ "--logo": `url(/logos/${ask.logo}.svg)` } as CSSProperties}
        />
        <p>
          <b>{ask.bot}</b> <small>{ask.age}</small>
          <br />
          <small>{ask.source}</small>
        </p>
        <PencilIcon size={18} />
        <MoonIcon size={19}>
          <path d="M14 2h3l-3 4h3M19 7h3l-3 4h3" strokeWidth={1.5} />
        </MoonIcon>
      </header>
      <h2>{ask.title}</h2>
      <p className="phone-body">{ask.body}</p>
      <dl>
        {ask.stats.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <span
        className="phone-stamp"
        style={{
          opacity: progress(mine, COMMIT_AT * 0.15, COMMIT_AT * 0.7),
        }}
      >
        {ask.suggested}
      </span>
    </div>
  );
};

/** The app's liquid release, on the film's clock: the colon stretches and its drops let go. */
const Release = ({ time }: { time: number }) => {
  const stretch = 1 + 0.12 * easeInOut(progress(time, 0, 0.12));
  const release = easeOut(progress(time, 0.12, 0.3));
  const apart = mix(9.3 * 1.12, 12.6, release);
  return (
    <svg viewBox="0 -3.2 32 38.4" width={96} fill="currentColor">
      {release < 0.5 ? (
        <path
          d={MARK_PATH}
          style={{
            transformOrigin: "16px 16px",
            scale: `${1 - release * 0.85} ${stretch}`,
          }}
        />
      ) : null}
      {release > 0 ? (
        <>
          <circle cx="16" cy={16 - apart} r="5.5" />
          <circle cx="16" cy={16 + apart} r="5.5" />
        </>
      ) : null}
    </svg>
  );
};

const TABS = [
  ["Inbox", InboxIcon],
  ["Sources", LayersIcon],
  ["Settings", SettingsIcon],
] as const;

const Screen = ({
  time,
  swipes,
  clear,
}: {
  time: number;
  swipes: readonly number[];
  clear: number;
}) => {
  const answered = swipes.filter((at) => time >= answeredAt(at)).length;
  const x = dragged(time, swipes[answered] ?? Number.POSITIVE_INFINITY);
  const left = ASKS.length - answered;
  const top = ASKS[answered];
  const last = ASKS[answered - 1];
  const said = answeredAt(swipes[answered - 1] ?? 0) + 0.06;
  // A notice comes down from the top edge, and the next one takes its place.
  const notice = easeOut(progress(time, said, said + 0.28));
  return (
    <div className="phone-screen">
      <span className="phone-clock">9:41</span>
      <span className="phone-status">
        <SignalIcon size={18} strokeWidth={4} />
        <WifiIcon size={18} strokeWidth={3} />
        <i />
      </span>
      <span className="phone-filter">
        <ListFilterIcon size={24} strokeWidth={1.75} />
      </span>
      <h1>Inbox</h1>
      <div className="phone-views">
        {["Needs you", "Snoozed", "Waiting", "Done"].map((view) => (
          <span key={view}>{view}</span>
        ))}
      </div>
      {top ? (
        <>
          {ASKS.slice(answered).map((ask, depth) => (
            <Card key={ask.bot} ask={ask} depth={depth} x={x} />
          ))}
          <div className="phone-answers">
            <span>{top.other}</span>
            <span>{top.suggested}</span>
          </div>
        </>
      ) : (
        <div className="phone-clear">
          <Release time={time - clear} />
          <b>All clear</b>
          <p>Nothing needs you. New asks from your bots land here.</p>
        </div>
      )}
      <nav>
        {TABS.map(([label, Icon], index) => (
          <span key={label}>
            <Icon size={25} strokeWidth={1.75}>
              {index === 0 ? (
                // The open tab's tray is a full one.
                <path
                  d="M2 12h6l2 3h4l2-3h6v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"
                  fill="currentColor"
                />
              ) : null}
            </Icon>
            {label}
            {index === 0 && left > 0 ? <b>{left}</b> : null}
          </span>
        ))}
      </nav>
      {last ? (
        <div
          className="phone-notice"
          style={{ translate: `0 ${(notice - 1) * 130}px` }}
        >
          {last.suggested} · {last.bot}
          <span>Undo</span>
        </div>
      ) : null}
      <span className="phone-island" />
    </div>
  );
};

const HAND = { size: 640, tip: [0.135, 0.05] } as const;
/** Where the finger comes down on a card, in points. */
const TOUCH = { x: 108, y: 500 };

/** Where the fingertip is, in points of the phone, and how far it is lifted off the glass. */
const fingerAt = (time: number, swipes: readonly number[]) => {
  const next = swipes.findIndex((at) => time < at + 0.05);
  const at = swipes[next];
  if (at === undefined) {
    // Done: it leaves by the corner it came from.
    const away = progress(
      time,
      (swipes.at(-1) ?? 0) + 0.05,
      (swipes.at(-1) ?? 0) + 0.5
    );
    return {
      x: TOUCH.x + HELD_TO + 420 * away ** 2,
      y: TOUCH.y + 640 * away ** 2,
      lift: Math.min(1, away * 3),
    };
  }
  const down = at - DRAG;
  if (time >= down) {
    const x = dragged(Math.min(time, at), at);
    return { x: TOUCH.x + x, y: TOUCH.y - x * 0.05, lift: 0 };
  }
  const before = swipes[next - 1];
  const from =
    before === undefined
      ? { at: down - 0.5, x: 560, y: 1050 }
      : { at: before + 0.05, x: TOUCH.x + HELD_TO, y: TOUCH.y };
  const back = easeInOut(progress(time, from.at, down));
  return {
    x: mix(from.x, TOUCH.x, back),
    y: mix(from.y, TOUCH.y, back) - Math.sin(back * Math.PI) * 34,
    lift: 1 - progress(time, down - 0.06, down),
  };
};

/**
 * The app on an iPhone, in its cards layout: a card held by a finger, its answer stamped on it
 * as it leaves, the next one coming up, until nothing is left.
 */
export const Phone = ({
  time,
  start,
  second,
  swipes,
  clear,
}: {
  time: number;
  start: number;
  second: number;
  swipes: readonly number[];
  clear: number;
}) => {
  const rise = easeOut(progress(time, start - 0.2, start + 0.55));
  const push = easeInOut(progress(time, start + 0.4, start + 1.2));
  const zoom = mix(1.1, 1.36, push);
  const middle = mix(SCREEN.height / 2, 452, push);
  const finger = fingerAt(time, swipes);
  const held = dragged(time, swipes.find((at) => time < at + LEAVE) ?? 99);
  // The phone gives a little under the finger.
  const turn = mix(-9, 0, rise) + clamp(held / HELD_TO) * 1.2;
  const x = WIDTH / 2 - (SCREEN.width / 2) * zoom;
  const y = HEIGHT / 2 - middle * zoom + (1 - rise) * 1100;
  const size = HAND.size * (1 + finger.lift * 0.05);
  return (
    <>
      <div className="phone-word" style={{ left: 24 }}>
        <Headline
          centred
          time={time}
          size={152}
          style={{ top: 290 }}
          lines={[
            { text: "On your", scale: 0.85, at: start },
            { text: "phone,", scale: 1.15, at: start + 0.2 },
          ]}
        />
      </div>
      <div className="phone-word" style={{ right: 24 }}>
        <Headline
          centred
          time={time}
          size={152}
          style={{ top: 290 }}
          lines={[
            { text: "just", scale: 0.85, at: second },
            { text: "swipe.", scale: 1.15, at: second + 0.15 },
          ]}
        />
      </div>
      <div
        className="phone"
        style={{
          ...SCREEN,
          transform: `translate(${x + (SCREEN.width / 2) * (zoom - 1)}px, ${y + (SCREEN.height / 2) * (zoom - 1)}px) scale(${zoom}) rotate(${turn}deg)`,
        }}
      >
        <Screen time={time} swipes={swipes} clear={clear} />
      </div>
      <img
        src={hand}
        alt=""
        className="phone-hand"
        style={{
          width: size,
          left: x + finger.x * zoom - size * HAND.tip[0],
          top: y + finger.y * zoom - size * HAND.tip[1] - finger.lift * 16,
        }}
      />
    </>
  );
};
