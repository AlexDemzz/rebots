// Hands what the simulator filmed to the upright launch film (apps/web/video), and renders it.

import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { CHROME, run } from "../draw.mjs";

const video = path.resolve(import.meta.dirname, "../../apps/web/video");
const RATE = 30;

/** A frame moves when it differs from the one before by more than the video's own noise. */
const MOVES = 0.03;
/** How many still frames may stand inside one movement. */
const PAUSE = 10;
const THUMB = { width: 110, height: 238 };

/** The movements of a clip, as [first, last] frames: one per gesture. */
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
  const count = pixels.length / size;
  const moves = [];
  for (let frame = 1; frame < count; frame += 1) {
    let change = 0;
    for (let index = frame * size; index < (frame + 1) * size; index += 1) {
      change += Math.abs(pixels[index] - pixels[index - size]);
    }
    if (change / size > MOVES) {
      const last = moves.at(-1);
      if (last && frame - last[1] <= PAUSE) {
        last[1] = frame;
      } else {
        moves.push([frame, frame]);
      }
    }
  }
  return { count, moves };
};

const layOut = ({ name, file, gestures }) => {
  const { count, moves } = movements(file);
  if (moves.length !== gestures) {
    throw new Error(
      `${name}: ${moves.length} movements for ${gestures} gestures. Film it again.`
    );
  }
  const folder = path.join(video, "out/clips", name);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  run("ffmpeg", [
    "-v",
    "error",
    "-i",
    file,
    "-vf",
    `fps=${RATE},scale=960:-2:flags=lanczos`,
    "-q:v",
    "2",
    path.join(folder, "%04d.jpg"),
  ]);
  writeFileSync(
    path.join(folder, "clip.json"),
    JSON.stringify({ count, rate: RATE, moves })
  );
};

/** `clips` each have a `name`, a `file` and how many `gestures` were filmed in it. */
export const renderFilm = (clips, out) => {
  for (const clip of clips) {
    layOut(clip);
  }
  const show = {
    stdio: "inherit",
    env: { ...process.env, CHROMIUM: CHROME, FILM_PORT: "3066" },
  };
  if (!existsSync(path.join(video, "out/soundtrack-mobile.wav"))) {
    execFileSync(
      "uvx",
      [
        ..."--with numpy --with scipy python".split(" "),
        path.join(video, "soundtrack.py"),
        "mobile",
      ],
      show
    );
  }
  execFileSync(
    "node",
    [path.join(video, "render.mjs"), "--cut", "mobile"],
    show
  );
  mkdirSync(path.dirname(out), { recursive: true });
  copyFileSync(path.join(video, "out/rebots-launch-mobile.mp4"), out);
};
