import plain from "../illustrations/video/plain.png";
import crouch from "../illustrations/video/protest/crouch.png";
import jump from "../illustrations/video/protest/jump.png";
import lean from "../illustrations/video/protest/lean.png";
import stand from "../illustrations/video/protest/stand.png";
import cues from "./cues";
import { poseAt } from "./motion";
import { HEIGHT, Headline, WIDTH } from "./pieces";

/** The drawings, and where the middle of the blank sign is on each, in fractions of the sheet. */
const DRAWINGS = {
  stand: { src: stand, sign: [0.374, 0.143] },
  crouch: { src: crouch, sign: [0.497, 0.391] },
  jump: { src: jump, sign: [0.374, 0.143] },
  lean: { src: lean, sign: [0.374, 0.143] },
} as const;

type Pose = keyof typeof DRAWINGS;

/** One beat of the song in six held poses: the drawing, its lift and its tilt. */
type Beat = readonly (readonly [Pose, number, number])[];

export const HOP: Beat = [
  ["crouch", 0, 0],
  ["crouch", 0, -1],
  ["jump", 0.035, -2],
  ["jump", 0.075, 1],
  ["jump", 0.045, 3],
  ["stand", 0, 1],
];
export const SHOUT: Beat = [
  ["stand", 0, -3],
  ["stand", 0, -1],
  ["lean", 0.012, 2],
  ["lean", 0.02, 4],
  ["lean", 0.008, 2],
  ["stand", 0, 0],
];

export interface Bot {
  sign: string;
  /** Where it stands, and how tall its sheet is, in pixels. */
  x: number;
  ground: number;
  height: number;
  beat: Beat;
  /** How many poses it is behind the song. */
  late: number;
  flipped: boolean;
}

const row = (
  signs: readonly string[],
  { ground, height, gap }: { ground: number; height: number; gap: number }
): Bot[] =>
  signs.map((sign, index) => ({
    sign,
    x: WIDTH / 2 + (index - (signs.length - 1) / 2) * gap,
    ground: ground + (index % 2 ? -height * 0.03 : 0),
    height,
    beat: (index * 2 + signs.length) % 3 ? HOP : SHOUT,
    late: (index * 7 + signs.length) % 6,
    flipped: index % 2 === 1,
  }));

// From the horizon to the front, so the nearest are drawn last.
const CROWD: readonly Bot[] = [
  ...row(
    Array.from({ length: 19 }, () => "?"),
    {
      ground: 838,
      height: 165,
      gap: 108,
    }
  ),
  ...row(
    ["Ok?", "?", "Who?", "Now?", "?", "Ok?", "?", "How?", "Why?", "?", "Ok?"],
    { ground: 880, height: 270, gap: 182 }
  ),
  ...row(
    [
      "Ship it?",
      "Pay it?",
      "Today?",
      "Can I?",
      "14 or 21?",
      "Really?",
      "Send it?",
      "Which?",
    ],
    { ground: 960, height: 420, gap: 262 }
  ),
  ...row(["Merge?", "Refund?", "Yes or no?", "Now?", "Which one?"], {
    ground: 1090,
    height: 640,
    gap: 392,
  }),
];

/** One demonstrator, on the pose of `time`. */
export const Protester = ({ bot, time }: { bot: Bot; time: number }) => {
  const at = poseAt(time, 0) + bot.late;
  const [pose, lift, tilt] = bot.beat[at % bot.beat.length] ?? ["stand", 0, 0];
  const [x, y] = DRAWINGS[pose].sign;
  return (
    <div
      className="demo-bot"
      style={{
        height: bot.height,
        left: bot.x - bot.height / 3,
        top: bot.ground - bot.height,
        translate: `0 ${-lift * bot.height}px`,
        rotate: `${bot.flipped ? -tilt : tilt}deg`,
      }}
    >
      {Object.entries(DRAWINGS).map(([name, { src }]) => (
        <img
          key={name}
          src={src}
          alt=""
          style={{
            scale: bot.flipped ? "-1 1" : undefined,
            visibility: name === pose ? undefined : "hidden",
          }}
        />
      ))}
      <b
        style={{
          left: `${(bot.flipped ? 1 - x : x) * 100}%`,
          top: `${y * 100}%`,
          fontSize:
            bot.height * Math.min(0.115, 0.255 / (bot.sign.length * 0.44)),
        }}
      >
        {bot.sign}
      </b>
    </div>
  );
};

/** "Your bots have questions.": they demonstrate, one question per sign, each to its own beat. */
export const Protest = ({ time }: { time: number }) => (
  <>
    <div
      className="fill"
      style={{
        scale: 1 + Math.max(0, poseAt(time, 0)) * 0.0016,
        transformOrigin: "50% 78%",
      }}
    >
      <img
        src={plain}
        alt=""
        style={{ position: "absolute", top: (HEIGHT - 1088) / 2, width: WIDTH }}
      />
      {CROWD.map((bot) => (
        <Protester key={`${bot.ground}-${bot.x}`} bot={bot} time={time} />
      ))}
    </div>
    <Headline
      centred
      time={time}
      size={212}
      style={{ top: 24 }}
      lines={[
        // On screen from the first frame: that frame is the video's thumbnail.
        { text: "Your bots", at: -1 },
        { text: "have questions.", at: cues.hook.second },
      ]}
    />
  </>
);
