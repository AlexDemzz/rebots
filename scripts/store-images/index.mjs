// Captures the app's screens and draws the images of its store pages.
//
//   pnpm store:images --ios Rebots.app --android rebots.apk   every device
//   pnpm store:images iphone --ios Rebots.app                 one device: iphone, ipad, android
//   pnpm store:images                                         draws again from the last screens
//
// The apps are release builds of apps/mobile with APP_VARIANT=development and
// EXPO_PUBLIC_API_URL=http://localhost:3100, given by their path on the Mac that runs the
// simulators. SIMULATOR_HOST=user@mac names that Mac when it is another machine. Needs what
// scripts/brand-assets.mjs needs, and ffmpeg.

import { fork } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { work } from "../draw.mjs";
import { DEVICES, SCENES } from "./config.mjs";
import { captureDevice, shareApi } from "./devices.mjs";
import { drawPoster } from "./poster.mjs";
import { cutPreview } from "./preview/index.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const screens = path.join(root, "apps/mobile/store-screens");

const { values: apps, positionals } = parseArgs({
  allowPositionals: true,
  options: { ios: { type: "string" }, android: { type: "string" } },
});
const unknown = positionals.filter((name) => !(name in DEVICES));
if (unknown.length > 0) {
  throw new Error(
    `Unknown device: ${unknown.join(", ")}. Pick from ${Object.keys(DEVICES).join(", ")}.`
  );
}
const names = positionals.length > 0 ? positionals : Object.keys(DEVICES);

const screenFile = (name, scene) => path.join(screens, name, `${scene}.png`);

const clipFile = (name, scene) => path.join(screens, name, `${scene}.mp4`);

const capture = async (toCapture) => {
  const api = fork(path.join(import.meta.dirname, "api.mjs"));
  const [started] = await Promise.race([
    once(api, "message"),
    once(api, "exit"),
  ]);
  if (started !== "ready") {
    throw new Error("The API did not start.");
  }
  const stopSharing = await shareApi();
  try {
    for (const name of toCapture) {
      const device = DEVICES[name];
      mkdirSync(path.join(screens, name), { recursive: true });
      captureDevice(name, device, apps[device.platform], {
        screen: (scene, png) => {
          writeFileSync(screenFile(name, scene), png);
          console.log(`captured ${name}/${scene}`);
        },
        clip: (scene, video) => {
          writeFileSync(clipFile(name, scene), video);
          console.log(`filmed ${name}/${scene}`);
        },
      });
    }
  } finally {
    stopSharing?.();
    api.kill();
  }
};

try {
  const toCapture = names.filter((name) => apps[DEVICES[name].platform]);
  if (toCapture.length > 0) {
    await capture(toCapture);
  }
  for (const name of names) {
    const device = DEVICES[name];
    const folder = path.join(root, device.folder);
    mkdirSync(folder, { recursive: true });
    for (const [index, scene] of device.scenes.entries()) {
      drawPoster({
        device,
        scene: SCENES[scene],
        screen: screenFile(name, scene),
        out: path.join(folder, `${name}-${index + 1}-${scene}.png`),
      });
      console.log(`drew ${name}/${scene}`);
    }
  }
  // The clips stay out of the repo, so a redraw elsewhere keeps the last cut.
  const filmed = names.filter((name) =>
    DEVICES[name].preview?.clips.every((clip) =>
      existsSync(clipFile(name, clip.name))
    )
  );
  await Promise.all(
    filmed.map(async (name) => {
      const { preview } = DEVICES[name];
      const out = path.join(root, preview.out);
      mkdirSync(path.dirname(out), { recursive: true });
      await cutPreview({
        preview,
        clips: preview.clips.map((clip) => ({
          ...clip,
          file: clipFile(name, clip.name),
        })),
        out,
      });
      console.log(`cut ${name}`);
    })
  );
} finally {
  rmSync(work, { recursive: true, force: true });
}
