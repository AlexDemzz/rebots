// Cuts the App Store's preview: what the simulator filmed, between the launch film's stamped
// headlines, squeegee, halftone and robot. A drawn glove shows each gesture.

import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { ACCENT_BOT_LOOP } from "../../../apps/web/src/components/landing/accent-bot-motion.ts";
import { MARK_PATH } from "../../../packages/client/src/mark-path.ts";
import {
  WORDMARK_LETTERS,
  WORDMARK_MARK,
  WORDMARK_VIEW_BOX,
} from "../../../packages/client/src/wordmark-path.ts";
import {
  dataUri,
  funkyCss,
  funkyHtml,
  INK,
  PAPER,
  run,
  work,
  YELLOW,
} from "../../draw.mjs";
import { openPage } from "./page.mjs";

const root = path.resolve(import.meta.dirname, "../../..");
const video = path.join(root, "apps/web/illustrations/video");
const drawing = (file) => pathToFileURL(path.join(video, file)).href;
const geist = path.join(root, "apps/mobile/assets/fonts/Geist-SemiBold.ttf");
// "Fork and Spoon" by Kevin MacLeod, CC BY 4.0: the end card gives the credit. 120 BPM, so
// every cut falls on a beat, half a second apart.
const SONG = path.join(import.meta.dirname, "fork-and-spoon.m4a");
const BEAT = 0.5;

const RATE = 30;
const WORKERS = 4;
// Apple refuses anything outside.
const SHORTEST = 15;
const LONGEST = 30;

const RISO_BLUE = "#152fc4";
const AMBER = "#f6c800";
const DEEP_BLUE = "#0f239a";

/** A frame moves when it differs from the one before by more than the video's own noise. */
const MOVES = 0.03;
/** How many still frames may stand inside one movement. */
const PAUSE = 10;

const THUMB = { width: 110, height: 238 };

/** The movements of a clip, as [first, last] frames. */
const movements = (file) => {
  const size = THUMB.width * THUMB.height;
  const pixels = run("ffmpeg", [
    "-v",
    "error",
    "-i",
    file,
    "-vf",
    `fps=${RATE},scale=${THUMB.width}:${THUMB.height},format=gray`,
    "-f",
    "rawvideo",
    "-",
  ]);
  const total = pixels.length / size;
  const found = [];
  for (let frame = 1; frame < total; frame += 1) {
    let change = 0;
    for (let index = frame * size; index < (frame + 1) * size; index += 1) {
      change += Math.abs(pixels[index] - pixels[index - size]);
    }
    if (change / size > MOVES) {
      const last = found.at(-1);
      if (last && frame - last[1] <= PAUSE) {
        last[1] = frame;
      } else {
        found.push([frame, frame]);
      }
    }
  }
  return found;
};

const SWIPE = [0, 0.26, 0.52];

/**
 * Keeps what moves at its own speed and gives every wait the length it is worth. Returns the
 * frames to play, and where the glove is when.
 */
const retime = ({ name, file, gestures, rest }, scale) => {
  const moves = movements(file);
  if (moves.length !== gestures.length) {
    throw new Error(
      `${name}: ${moves.length} movements for ${gestures.length} gestures. Film it again.`
    );
  }
  const order = [];
  const touches = [];
  const hold = (frame, seconds) => {
    order.push(
      ...Array.from({ length: Math.round(seconds * RATE) }, () => frame)
    );
  };
  for (const [index, { wait, swipe, tap }] of gestures.entries()) {
    const [first, last] = moves[index];
    hold(first - 1, wait);
    const at = order.length / RATE;
    const points = swipe
      ? [
          swipe.from,
          swipe.to,
          [swipe.to[0] + (swipe.to[0] - swipe.from[0]) / 2, swipe.to[1]],
        ]
      : [tap];
    touches.push({
      at: at - (tap ? 0.08 : 0.04),
      until: at + (tap ? 0.14 : SWIPE.at(-1)),
      path: points.map(([x, y], step) => [SWIPE[step], x * scale, y * scale]),
    });
    for (let frame = first; frame <= last; frame += 1) {
      order.push(frame);
    }
  }
  hold(moves.at(-1)[1], rest);
  return { order, touches };
};

const extractFrames = (name, file, { width, height }) => {
  const folder = path.join(work, `clip-${name}`);
  mkdirSync(folder, { recursive: true });
  run("ffmpeg", [
    "-v",
    "error",
    "-i",
    file,
    "-vf",
    `fps=${RATE},scale=${width}:${height}:flags=lanczos`,
    path.join(folder, "%04d.png"),
  ]);
  return (frame) =>
    pathToFileURL(
      path.join(folder, `${String(frame + 1).padStart(4, "0")}.png`)
    ).href;
};

const onBeat = (time) => Math.ceil(time / BEAT) * BEAT;

const TITLE = 1.5;
const SWEEP = 0.95;
const END = 3;

/** Every time of the film. Each clip comes after its headline and leaves in halftone. */
const planCues = (clips) => {
  const titles = [];
  const scenes = [];
  const wipes = [];
  let now = 0;
  for (const [index, { name, order, touches }] of clips.entries()) {
    const sweep = { from: now + TITLE, to: now + TITLE + SWEEP };
    // The first frame stands for the film where it does not play: its words are already there.
    titles.push({ from: now, to: sweep.to, stamp: index === 0 ? -0.5 : 0 });
    const start = sweep.from + 0.3;
    const to = onBeat(start + order.length / RATE);
    scenes.push({
      name,
      from: sweep.from,
      to,
      start,
      sweep,
      touches: touches.map((touch) => ({
        ...touch,
        at: touch.at + start,
        until: touch.until + start,
      })),
    });
    wipes.push({
      at: to,
      color: index === clips.length - 1 ? YELLOW : RISO_BLUE,
    });
    now = to;
  }
  return {
    lineEvery: 0.3,
    titles,
    clips: scenes,
    wipes,
    end: { from: now, join: now + 0.3, word: now + 0.5 },
    length: now + END,
  };
};

const GROUNDS = [
  { paper: YELLOW, ink: INK, dots: AMBER, misprint: RISO_BLUE },
  { paper: RISO_BLUE, ink: YELLOW, dots: DEEP_BLUE, misprint: INK },
];

const writePage = ({ width, height, font }, titles, film) => {
  const canvas = (color) =>
    `<canvas data-color="${color}" width="${width}" height="${height}"></canvas>`;
  const script = readFileSync(
    path.join(import.meta.dirname, "film.js"),
    "utf-8"
  );
  const page = path.join(work, "film.html");
  writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><style>${funkyCss()}
@font-face { font-family: Geist; font-weight: 600; src: url(${dataUri(geist, "font/ttf")}); }
html, body { margin: 0; background: ${PAPER}; }
main { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; }
section, canvas, #app img, #wet { position: absolute; inset: 0; width: ${width}px; height: ${height}px; overflow: hidden; }
section { display: grid; place-content: center; text-align: center; }
h1 { position: relative; font-size: ${font}px; }
h1 span { margin-left: 0 !important; }
#wet { background: ${RISO_BLUE}; }
#app #hand { inset: auto; height: auto; }
.squeegee, #rider { position: absolute; }
#end { background: ${YELLOW}; color: ${INK}; }
#logo { position: absolute; left: 17%; top: 50%; width: 66%; overflow: visible; }
#letters { transform-box: fill-box; }
#mark { transform-origin: 16px 16px; }
#end p { position: absolute; inset-inline: 0; margin: 0; top: ${height * 0.5 + width * 0.24}px; font: 600 ${width * 0.047}px/1.4 Geist; letter-spacing: -0.02em; }
#end p + p { top: auto; bottom: ${height * 0.03}px; font-size: ${width * 0.02}px; letter-spacing: 0; }
#end small { font-size: inherit; opacity: 0.6; }
</style>
<main>
${titles
  .map((lines, index) => {
    const { paper, ink, dots, misprint } = GROUNDS[index % GROUNDS.length];
    return `<section class="title" style="background:${paper};color:${ink};--misprint:${misprint}">${canvas(dots)}<h1>${funkyHtml(lines)}</h1></section>`;
  })
  .join("\n")}
<div id="wet"></div>
<section id="app"><img alt=""><img id="hand" alt=""></section>
<img class="squeegee" alt=""><img class="squeegee" alt="">
<canvas id="wipes" width="${width}" height="${height}"></canvas>
<section id="end">${canvas(AMBER)}
  <svg id="logo" viewBox="${WORDMARK_VIEW_BOX}"><g id="letters"><path d="${WORDMARK_LETTERS}"/></g><g transform="${WORDMARK_MARK}"><circle cx="16" r="5.5"/><circle cx="16" r="5.5"/><path id="mark" d="${MARK_PATH}"/></g></svg>
  <p>Free and open source.<br>Sign in to start.</p>
  <p><small>Music: “Fork and Spoon” by Kevin MacLeod (incompetech.com), CC BY 4.0, edited</small></p>
  <div id="rider"></div>
</section>
</main>
<script>window.film = ${JSON.stringify(film)};</script>
<script>${script}</script>`
  );
  return pathToFileURL(page).href;
};

const encode = (args, stdin) => {
  const child = spawn("ffmpeg", ["-v", "error", "-y", ...args], {
    stdio: [stdin, "inherit", "inherit"],
  });
  const finish = async () => {
    const [code] = await once(child, "exit");
    if (code) {
      throw new Error("ffmpeg failed");
    }
  };
  return { stdin: child.stdin, done: finish() };
};

/** Draws one stretch of the film, frame after frame, into a lossless file. */
const drawPart = async ({ index, from, to, file }, url, size) => {
  const page = await openPage(index, url, size);
  const { stdin, done } = encode(
    [
      ...`-f image2pipe -c:v png -r ${RATE} -i - -c:v libx264rgb -qp 0 -preset ultrafast -threads 2`.split(
        " "
      ),
      file,
    ],
    "pipe"
  );
  const draw = async (frame) => {
    if (frame === to) {
      return;
    }
    if (!stdin.write(await page.frame(frame / RATE))) {
      await once(stdin, "drain");
    }
    await draw(frame + 1);
  };
  await draw(from);
  stdin.end();
  await Promise.all([done, page.close()]);
};

/** `clips` are in order, each with its `file`, its `gestures` and the `lines` that announce it. */
export const cutPreview = async ({ preview, clips, out, stills }) => {
  const size = { width: preview.width, height: preview.height };
  const timed = clips.map((clip) => {
    const { order, touches } = retime(clip, preview.width / preview.points);
    const frameUrl = extractFrames(clip.name, clip.file, size);
    return { name: clip.name, order, touches, frames: order.map(frameUrl) };
  });
  const cues = planCues(timed);
  if (cues.length < SHORTEST || cues.length > LONGEST) {
    throw new Error(
      `The preview lasts ${cues.length}s. Apple takes ${SHORTEST} to ${LONGEST}.`
    );
  }
  const { sheet, columns, rows, holds } = ACCENT_BOT_LOOP;
  const url = writePage(
    preview,
    clips.map(({ lines }) => lines),
    {
      ...size,
      font: preview.font,
      rate: RATE,
      cues,
      clips: Object.fromEntries(
        timed.map(({ name, frames }) => [name, frames])
      ),
      art: {
        hand: drawing("phone/hand.png"),
        squeegee: [drawing("squeegee/a.png"), drawing("squeegee/kick.png")],
      },
      robot: {
        sheet: pathToFileURL(path.join(root, "apps/web/public", sheet)).href,
        columns,
        rows,
        holds,
        size: Math.round(preview.width * 0.46),
      },
    }
  );

  if (stills) {
    const page = await openPage("stills", url, size);
    const draw = async ([time, ...rest]) => {
      writeFileSync(
        path.join(stills.folder, `${time.toFixed(2).padStart(5, "0")}.png`),
        await page.frame(time)
      );
      if (rest.length > 0) {
        await draw(rest);
      }
    };
    await draw(stills.times);
    await page.close();
    return cues;
  }

  const total = Math.round(cues.length * RATE);
  const parts = Array.from({ length: WORKERS }, (_, index) => ({
    index,
    from: Math.round((total * index) / WORKERS),
    to: Math.round((total * (index + 1)) / WORKERS),
    file: path.join(work, `part-${index}.mkv`),
  }));
  await Promise.all(parts.map((part) => drawPart(part, url, size)));
  const list = path.join(work, "parts.txt");
  writeFileSync(list, parts.map(({ file }) => `file '${file}'\n`).join(""));
  const fade = `afade=t=out:st=${cues.length - 1.2}:d=1.2`;
  await encode(
    [
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      list,
      "-i",
      SONG,
      "-t",
      String(cues.length),
      "-af",
      fade,
      "-vf",
      "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
      ..."-c:v libx264 -profile:v high -level 4.0 -preset slow -crf 14 -maxrate 12M -bufsize 12M".split(
        " "
      ),
      ..."-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv".split(
        " "
      ),
      ..."-c:a aac -b:a 256k -ar 48000 -ac 2 -movflags +faststart".split(" "),
      out,
    ],
    "ignore"
  ).done;
  return cues;
};
