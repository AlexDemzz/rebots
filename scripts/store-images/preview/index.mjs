// Cuts the App Store's preview from what the simulator filmed. Apple refuses one that leaves the
// app (guideline 2.3.4), so the app is on screen from the first frame to the last. The launch
// film's stamped headlines, squeegee, glove and robot are laid over it.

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
 * frames to play, where the glove is when, and the waits.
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
  // When the app stands still: before each gesture, and at the end.
  const waits = [];
  const hold = (frame, seconds) => {
    const from = order.length / RATE;
    waits.push({ from, to: from + seconds });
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
  return { order, touches, waits };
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

const SWEEP = 0.95;
/** The glove needs the end of a wait to come in. */
const GLOVE = 0.55;

const GROUNDS = {
  yellow: { paper: YELLOW, ink: INK, misprint: RISO_BLUE },
  blue: { paper: RISO_BLUE, ink: YELLOW, misprint: INK },
};

/** Every time of the film. The squeegee pulls each clip over the one before. */
const planCues = (clips) => {
  const scenes = [];
  const bands = [];
  let now = 0;
  for (const [
    index,
    { name, order, touches, waits, ...clip },
  ] of clips.entries()) {
    const sweep = index > 0 ? { from: now, to: now + SWEEP } : null;
    const start = sweep ? sweep.from + 0.3 : 0;
    scenes.push({
      name,
      from: now,
      start,
      sweep,
      touches: touches.map((touch) => ({
        ...touch,
        at: touch.at + start,
        until: touch.until + start,
      })),
    });
    for (const { before } of clip.headlines) {
      const wait = waits[before];
      const first = index === 0 && before === 0;
      bands.push({
        // The first frame stands for the film where it does not play: its words are there.
        from: first
          ? -0.5
          : start + wait.from + (sweep && before === 0 ? 0.6 : 0.1),
        to: start + wait.to - GLOVE,
        stamp: first ? 0 : 0.12,
      });
    }
    now = onBeat(start + order.length / RATE);
  }
  const last = clips.at(-1);
  const from = scenes.at(-1).start + last.waits.at(-1).from + 0.4;
  return {
    clips: scenes,
    bands,
    end: { from, to: now + 1, join: from + 0.25, word: from + 0.4 },
    length: now,
  };
};

const writePage = ({ width, height, font }, headlines, film) => {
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
#app, #under, .screen img, #wet { position: absolute; inset: 0; width: ${width}px; height: ${height}px; overflow: hidden; }
#wet { background: ${RISO_BLUE}; }
#hand, .squeegee, #rider { position: absolute; }
.band { position: absolute; left: -5%; width: 110%; box-sizing: border-box; padding: ${font * 0.34}px 5% ${font * 0.4}px; rotate: -3deg; text-align: center; }
h1 { font-size: ${font}px; }
h1 span { margin-left: 0 !important; }
#end { top: 41%; rotate: none; padding-block: ${width * 0.11}px ${width * 0.035}px; background: ${YELLOW}; color: ${INK}; }
#logo { display: block; width: 62%; margin: 0 auto; overflow: visible; }
#letters { transform-box: fill-box; }
#mark { transform-origin: 16px 16px; }
#end p { margin: ${width * 0.055}px 0 0; font: 600 ${width * 0.047}px/1.4 Geist; letter-spacing: -0.02em; }
#end p + p { font-size: ${width * 0.02}px; letter-spacing: 0; }
#end small { font-size: inherit; opacity: 0.6; }
</style>
<main>
<div id="under" class="screen"><img alt=""></div>
<div id="wet"></div>
<div id="app" class="screen"><img alt=""></div>
<img id="hand" alt="">
${headlines
  .map(({ lines, ground, top }) => {
    const { paper, ink, misprint } = GROUNDS[ground];
    return `<div class="band" style="top:${top * 100}%;background:${paper};color:${ink};--misprint:${misprint}"><h1>${funkyHtml(lines)}</h1></div>`;
  })
  .join("\n")}
<img class="squeegee" alt=""><img class="squeegee" alt="">
<div id="end" class="band">
  <svg id="logo" viewBox="${WORDMARK_VIEW_BOX}"><g id="letters"><path d="${WORDMARK_LETTERS}"/></g><g transform="${WORDMARK_MARK}"><circle cx="16" r="5.5"/><circle cx="16" r="5.5"/><path id="mark" d="${MARK_PATH}"/></g></svg>
  <p>Free and open source. Sign in to start.</p>
  <p><small>Music: “Fork and Spoon” by Kevin MacLeod (incompetech.com), CC BY 4.0, edited</small></p>
</div>
<div id="rider"></div>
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

/** `clips` are in order, each with its `file`, its `gestures` and the `headlines` laid over it. */
export const cutPreview = async ({ preview, clips, out, stills }) => {
  const size = { width: preview.width, height: preview.height };
  const timed = clips.map((clip) => {
    const timing = retime(clip, preview.width / preview.points);
    const frameUrl = extractFrames(clip.name, clip.file, size);
    return { ...clip, ...timing, frames: timing.order.map(frameUrl) };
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
    clips.flatMap(({ headlines }) => headlines),
    {
      ...size,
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
