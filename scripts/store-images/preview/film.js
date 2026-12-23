// The App Store's preview, drawn by the page that index.mjs writes. Like the launch film, all of
// it is a function of the time: window.seek(time) draws any moment alone. `window.film` holds the
// sizes, the times and the pictures. The app is on screen in every frame: all else is laid over it.

const { width, height, art, clips, cues, robot } = window.film;

const clamp = (value, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));
const progress = (time, from, to) => clamp((time - from) / (to - from));
const mix = (from, to, amount) => from + (to - from) * amount;
const easeOut = (amount) => 1 - (1 - amount) ** 4;
const easeInOut = (amount) =>
  amount < 0.5 ? 8 * amount ** 4 : 1 - (-2 * amount + 2) ** 4 / 2;

/** Stop motion: the value of the pose held at `time`. The last one stays. */
const POSES_PER_SECOND = 12;
const poseAt = (time, start) =>
  Math.floor((time - start) * POSES_PER_SECOND + 1e-6);
const pose = (time, start, values) =>
  values[clamp(poseAt(time, start), 0, values.length - 1)];

const element = (selector) => document.querySelector(selector);
const show = (node, shown) => {
  // Shown means as its parent is, which may be hidden.
  node.style.visibility = shown ? "" : "hidden";
};

const LINE_EVERY = 0.3;
const LETTER_EVERY = 1 / 30;
const SHADOWS = [
  "0.07em 0.05em 0 var(--misprint)",
  "-0.04em 0.03em 0 var(--misprint)",
  "0.02em 0 0 var(--misprint)",
  "none",
];
/** Stamps a headline on, one letter after the other, the second ink not in register yet. */
const stampTitle = (title, time, start) => {
  let line = -1;
  let letter = 0;
  for (const node of title.querySelectorAll("i")) {
    const row = [...title.querySelectorAll("span")].indexOf(node.parentElement);
    letter = row === line ? letter + 1 : 0;
    line = row;
    const at = start + row * LINE_EVERY + letter * LETTER_EVERY;
    node.style.opacity = time >= at ? 1 : 0;
    node.style.scale = pose(time, at, [1.45, 0.92, 1.04, 1]);
    node.style.textShadow = pose(time, at, SHADOWS);
  }
};

// The squeegee is as tall as the frame, so most of it is outside. Its rubber stands at
// BLADE from the drawing's left edge.
const SQUEEGEE = height * 1.157;
const BLADE = SQUEEGEE * 0.155;
const STREAKS = 27;
/** A dry brush: how late each streak of ink is, between 0 and 1. */
const LATE = Array.from({ length: STREAKS }, (_, index) => {
  const grain = Math.abs(Math.sin(index * 12.9898) * 43_758.5453) % 1;
  return 0.12 + 0.88 * grain ** 1.4;
});
/** The rough edge a dry brush leaves along `x`, from the top of a box to its bottom. */
const roughEdge = (x, reach, tall, streaks = STREAKS) =>
  Array.from({ length: streaks }, (_, index) => {
    const at = x + LATE[index] * reach;
    const step = tall / streaks;
    const top = index * step;
    return [
      `${at}px ${top}px`,
      `${at + reach * 0.05}px ${top + step * 0.35}px`,
      `${at - reach * 0.03}px ${top + step * 0.4}px`,
      `${at}px ${top + step}px`,
    ];
  }).flat();
/** What the blade has gone over, from its edge at `x` to the right of the frame. */
const inked = (x, reach) =>
  `polygon(${width}px 0, ${roughEdge(x, reach, height).join(", ")}, ${width}px ${height}px)`;

const kicks = [...document.querySelectorAll(".squeegee")];
const blue = element("#wet");
/** It scrapes a scene off and leaves the next one printed behind it, over a coat of blue. */
const sweepIn = (scene, time, { from, to }) => {
  const crossing = time >= from && time < to;
  const amount = progress(time, from, to);
  const eased = amount + 0.07 * Math.sin(amount * Math.PI * 2);
  const blade = mix(width + 60, -SQUEEGEE * 0.95, eased);
  const wet = Math.sin(amount * Math.PI);
  scene.style.clipPath = crossing ? inked(blade + 60, 300 * wet) : "none";
  if (!crossing) {
    return;
  }
  show(blue, true);
  blue.style.clipPath = inked(blade + 24, 60 * wet);
  for (const [index, kick] of kicks.entries()) {
    show(kick, poseAt(time, from) % kicks.length === index);
    kick.style.width = `${SQUEEGEE}px`;
    kick.style.left = `${blade - BLADE}px`;
    kick.style.top = `${-height * 0.079 + index * 8}px`;
  }
};

const HAND = { size: width * 0.72, tip: [0.135, 0.05] };
const hand = element("#hand");
/** How long it takes from one gesture to the next, or in and out of the frame. */
const REACH = 0.34;
const AWAY = { x: width * 1.2, y: height * 1.02 };

/** Where the finger is on the glass, `since` seconds into a gesture. */
const alongPath = (path, since) => {
  const step = path.findLastIndex(([offset]) => since >= offset);
  const [begins, x, y] = path[Math.max(0, step)];
  const [ends, toX, toY] = path[step + 1] ?? path.at(-1);
  const part = ends > begins ? progress(since, begins, ends) : 0;
  return { x: mix(x, toX, part), y: mix(y, toY, part) };
};

/** Where the glove is while the app plays: on the glass at every gesture, off it in between. */
const placeHand = (time, touches) => {
  const now = touches.find(({ at, until }) => time >= at && time < until);
  if (now) {
    return { ...alongPath(now.path, time - now.at), lift: 0 };
  }
  const next = touches.find(({ at }) => time < at);
  const before = touches.findLast(({ until }) => time >= until);
  const left = before && alongPath(before.path, Number.POSITIVE_INFINITY);
  // Between two gestures far apart it leaves the frame, so the question can be read.
  const stays = next && before && next.at - before.until < REACH * 2.5;
  if (next && (stays || time >= next.at - REACH)) {
    const from = stays ? left : AWAY;
    const to = alongPath(next.path, 0);
    const begins = stays ? before.until : next.at - REACH;
    const amount = easeInOut(progress(time, begins, next.at));
    return {
      x: mix(from.x, to.x, amount),
      y: mix(from.y, to.y, amount) - Math.sin(amount * Math.PI) * 60,
      lift: 1 - progress(time, next.at - 0.07, next.at),
    };
  }
  if (!left) {
    return { ...AWAY, lift: 1 };
  }
  const amount = progress(time, before.until, before.until + REACH) ** 2;
  return {
    x: mix(left.x, AWAY.x, amount),
    y: mix(left.y, AWAY.y, amount),
    lift: Math.min(1, amount * 3),
  };
};

const moveHand = (time, touches) => {
  const { x, y, lift } = placeHand(time, touches);
  const size = HAND.size * (1 + lift * 0.05);
  hand.style.width = `${size}px`;
  hand.style.left = `${x - size * HAND.tip[0]}px`;
  hand.style.top = `${y - size * HAND.tip[1] - lift * 26}px`;
};

const app = element("#app");
const under = element("#under");
const frames = {};
const layFrame = (layer, { name, start }, time) => {
  const list = clips[name];
  const index = clamp(
    Math.floor((time - start) * window.film.rate + 1e-6),
    0,
    list.length - 1
  );
  layer.querySelector("img").replaceWith(frames[list[index]].cloneNode());
};

/** A band of ink rolled across the app, with a headline or the name on it, then rolled off. */
const ROLL = 0.26;
const BAND_STREAKS = 9;
const rollBand = (band, time, { from, to }) => {
  show(band, time >= from && time < to + ROLL);
  const wide = band.offsetWidth;
  const tall = band.offsetHeight;
  const on = mix(-160, wide + 40, easeInOut(progress(time, from, from + ROLL)));
  const off = mix(-200, wide + 40, easeInOut(progress(time, to, to + ROLL)));
  const right = roughEdge(on, 120, tall, BAND_STREAKS);
  const left = roughEdge(off, 120, tall, BAND_STREAKS).toReversed();
  band.style.clipPath = `polygon(${[...right, ...left].join(", ")})`;
};

const logo = element("#logo");
const openLogo = (time, { join, word }) => {
  const apart = pose(time, join - 0.25, [9, 6, 3, 0]);
  const open = easeOut(progress(time, word, word + 0.4));
  const letters = logo.querySelector("#letters");
  letters.style.clipPath = `inset(-20% ${mix(56, -5, open)}% -20% ${mix(26, -5, open)}%)`;
  letters.style.opacity = open ? 1 : 0;
  const [top, bottom] = logo.querySelectorAll("circle");
  top.setAttribute("cy", 6.7 - apart);
  bottom.setAttribute("cy", 25.3 + apart);
  show(top, apart > 0);
  show(bottom, apart > 0);
  const mark = logo.querySelector("#mark");
  show(mark, apart === 0);
  mark.style.scale = pose(time, join, [
    "1.18 0.84",
    "0.93 1.08",
    "1.03 0.98",
    "1",
  ]);
  show(logo, time >= join - 0.25);
};

/** The robot of the landing rides its ticket in and sits on the name. */
const rider = element("#rider");
const ride = (time, { word }) => {
  const land = easeOut(progress(time, word, word + 0.9));
  const cycle = robot.holds.reduce((sum, hold) => sum + hold, 0);
  let left = (time * 1000) % cycle;
  let frame = 0;
  while (left >= robot.holds[frame]) {
    left -= robot.holds[frame];
    frame += 1;
  }
  const column = frame % robot.columns;
  const row = Math.floor(frame / robot.columns);
  rider.style.backgroundPosition = `${(column / Math.max(1, robot.columns - 1)) * 100}% ${(row / Math.max(1, robot.rows - 1)) * 100}%`;
  rider.style.left = `${mix(width * 1.1, (width - robot.size) / 2, land)}px`;
  rider.style.top = `${mix(-robot.size, end.offsetTop - robot.size * 0.86, land)}px`;
  rider.style.rotate = `${mix(-14, 0, land)}deg`;
  show(rider, time >= word);
};

const rise = (node, time, at) => {
  const shown = easeOut(progress(time, at, at + 0.35));
  node.style.opacity = shown;
  node.style.translate = `0 ${(1 - shown) * 28}px`;
};

const bands = [...document.querySelectorAll(".band")];
const end = element("#end");

window.seek = (time) => {
  show(blue, false);
  for (const kick of kicks) {
    show(kick, false);
  }
  const current = cues.clips.findLastIndex(({ from }) => time >= from);
  const clip = cues.clips[current];
  const before = cues.clips[current - 1];
  show(under, Boolean(before) && time < clip.sweep.to);
  if (before) {
    layFrame(under, before, time);
  }
  layFrame(app, clip, time);
  moveHand(time, clip.touches);
  if (clip.sweep) {
    sweepIn(app, time, clip.sweep);
  }
  for (const [index, cue] of cues.bands.entries()) {
    rollBand(bands[index], time, cue);
    stampTitle(bands[index], time, cue.from + cue.stamp);
  }
  rollBand(end, time, cues.end);
  openLogo(time, cues.end);
  ride(time, cues.end);
  for (const [index, line] of end.querySelectorAll("p").entries()) {
    rise(line, time, cues.end.word + 0.2 + index * 0.1);
  }
};

const start = async () => {
  hand.src = art.hand;
  for (const [index, kick] of kicks.entries()) {
    kick.src = art.squeegee[index];
  }
  rider.style.backgroundImage = `url(${robot.sheet})`;
  rider.style.backgroundSize = `${robot.columns * 100}% ${robot.rows * 100}%`;
  rider.style.width = `${robot.size}px`;
  rider.style.height = `${robot.size}px`;
  await Promise.all(
    [...new Set(Object.values(clips).flat())].map(async (src) => {
      const image = new Image(width, height);
      image.src = src;
      await image.decode();
      frames[src] = image;
    })
  );
  await Promise.all([hand, ...kicks].map((image) => image.decode()));
  await document.fonts.ready;
  await Promise.all([...document.fonts].map((face) => face.load()));
  window.seek(0);
};
window.ready = start();
