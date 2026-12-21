// Renders the Re:bots raster assets from the mark and the riso artwork: icons, tray images,
// the Open Graph image, the smaller widths of the illustrations served with `srcset` and the
// stop-motion strip of the one-key scene.
//
//   node scripts/brand-assets.mjs            every asset
//   node scripts/brand-assets.mjs og sizes   only the ones named: icons, desktop, tray, og, sizes, motion
//
// Needs Google Chrome (CHROME_PATH overrides the macOS default) and ImageMagick's `magick`.
// The illustrations themselves come from the rebots-illustration skill.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { funkyLayout } from "../apps/web/src/components/brand/funky-letters.ts";
import { MARK_PATH } from "../apps/web/src/components/brand/mark-path.ts";
import { HERO_LINES } from "../apps/web/src/components/landing/hero-lines.ts";
import {
  ONE_KEY_FRAME_WIDTH,
  ONE_KEY_FRAMES,
  ONE_KEY_STRIP,
} from "../apps/web/src/components/landing/one-key-motion.ts";

const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const root = path.resolve(import.meta.dirname, "..");
const webPublic = path.join(root, "apps/web/public");
const illustrations = path.join(root, "apps/web/illustrations");
const desktop = path.join(root, "apps/desktop");
const work = mkdtempSync(path.join(tmpdir(), "rebots-assets-"));

// sRGB values of the brand tokens in packages/ui/src/styles/globals.css.
const YELLOW = "#ffde09";
const INK = "#000000";
const PAPER = "#f9f7ee";

const MARK_CENTER = 16;
const MARK_HEIGHT = 29.6;

const run = (command, args) => execFileSync(command, args, { stdio: "pipe" });

const dataUri = (file, type) =>
  `data:${type};base64,${readFileSync(file).toString("base64")}`;

const screenshot = (html, width, height, out) => {
  const page = path.join(work, `${path.basename(out)}.html`);
  writeFileSync(
    page,
    `<!doctype html><meta charset="utf-8"><style>html,body{margin:0}svg,img{display:block}</style>${html}`
  );
  run(CHROME, [
    "--headless=new",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--default-background-color=00000000",
    `--user-data-dir=${path.join(work, "profile")}`,
    `--window-size=${width},${height}`,
    `--screenshot=${out}`,
    pathToFileURL(page).href,
  ]);
};

const resize = (source, size, out) =>
  run("magick", [source, "-resize", size, "-strip", out]);

const round = (value) => Number(value.toFixed(3));

/** The mark centered in a `size` box, `ratio` of the box tall. */
const markIn = (size, ratio, fill = INK) => {
  const scale = round((size * ratio) / MARK_HEIGHT);
  const offset = round(size / 2 - MARK_CENTER * scale);
  return `<path fill="${fill}" transform="translate(${offset} ${offset}) scale(${scale})" d="${MARK_PATH}"/>`;
};

const tile = ({ size, corner, mark }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${round(size * corner)}" fill="${YELLOW}"/>${markIn(size, mark)}</svg>`;

const SQUIRCLE = 0.224;

const webIcons = () => {
  // Below 48px the mark runs larger than on the app icon so the bridge survives.
  writeFileSync(
    path.join(webPublic, "favicon.svg"),
    `${tile({ size: 32, corner: SQUIRCLE, mark: 0.72 })}\n`
  );
  const small = path.join(work, "favicon.png");
  screenshot(
    tile({ size: 512, corner: SQUIRCLE, mark: 0.72 }),
    512,
    512,
    small
  );
  run("magick", [
    small,
    "-define",
    "icon:auto-resize=48,32,16",
    path.join(webPublic, "favicon.ico"),
  ]);

  const rounded = path.join(work, "icon.png");
  screenshot(
    tile({ size: 512, corner: SQUIRCLE, mark: 0.62 }),
    512,
    512,
    rounded
  );
  resize(rounded, "512x512", path.join(webPublic, "icon-512.png"));
  resize(rounded, "192x192", path.join(webPublic, "icon-192.png"));

  // Full bleed: the platform cuts its own shape, so the mark stays inside the safe circle.
  const bleed = path.join(work, "bleed.png");
  screenshot(tile({ size: 512, corner: 0, mark: 0.5 }), 512, 512, bleed);
  resize(bleed, "512x512", path.join(webPublic, "icon-maskable-512.png"));
  resize(bleed, "192x192", path.join(webPublic, "icon-maskable-192.png"));
  const touch = path.join(work, "touch.png");
  screenshot(tile({ size: 512, corner: 0, mark: 0.58 }), 512, 512, touch);
  resize(touch, "180x180", path.join(webPublic, "apple-touch-icon.png"));
};

const desktopIcon = () => {
  // macOS icon grid: an 824px tile centered on a 1024px canvas, with its own soft shadow.
  const size = 824;
  const html = `<div style="width:1024px;height:1024px;display:grid;place-items:center"><div style="border-radius:${size * SQUIRCLE}px;overflow:hidden;box-shadow:0 0 0 1px rgb(0 0 0 / 0.08),0 12px 24px rgb(0 0 0 / 0.24)">${tile({ size, corner: 0, mark: 0.62 })}</div></div>`;
  const out = path.join(work, "desktop.png");
  screenshot(html, 1024, 1024, out);
  resize(out, "1024x1024", path.join(desktop, "resources/icon.png"));
};

// The released colon of the brand motion: the bridge is gone and each drop sits 3.3 units further out.
const RELEASED_DROPS =
  '<circle cx="16" cy="3.4" r="5.5"/><circle cx="16" cy="28.6" r="5.5"/>';

const trayImages = () => {
  const states = {
    trayWaitingTemplate: `<path d="${MARK_PATH}"/>`,
    trayIdleTemplate: RELEASED_DROPS,
  };
  for (const [name, shape] of Object.entries(states)) {
    const big = path.join(work, `${name}.png`);
    screenshot(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 -5 28 42" width="240" height="360" fill="${INK}">${shape}</svg>`,
      240,
      360,
      big
    );
    resize(big, "12x18", path.join(desktop, `static/${name}.png`));
    resize(big, "24x36", path.join(desktop, `static/${name}@2x.png`));
  }
};

// Drawn with the same rule as the FunkyHeadline component.
const funkyHtml = (lines) =>
  funkyLayout(lines)
    .lines.map((line) => {
      const letters = line.letters
        .map((letter) =>
          letter.char === " "
            ? " "
            : `<i style="rotate:${letter.rotate}deg;translate:0 ${letter.shift}em">${letter.char}</i>`
        )
        .join("");
      return `<span style="font-size:${line.scale}em;margin-left:${line.inset}em">${letters}</span>`;
    })
    .join("");

const openGraph = () => {
  const require = createRequire(path.join(root, "packages/ui/package.json"));
  const calSans = dataUri(
    require.resolve("@fontsource/cal-sans/files/cal-sans-latin-400-normal.woff2"),
    "font/woff2"
  );
  const londrina = dataUri(
    require.resolve("@fontsource/londrina-solid/files/londrina-solid-latin-900-normal.woff2"),
    "font/woff2"
  );
  const sceneFile = path.join(work, "og-scene.png");
  resize(path.join(illustrations, "hero-scene.png"), "1280x", sceneFile);
  const scene = dataUri(sceneFile, "image/png");
  const html = `<style>
@font-face { font-family: "Cal Sans"; src: url(${calSans}) format("woff2"); }
@font-face { font-family: "Londrina Solid"; font-weight: 900; src: url(${londrina}) format("woff2"); }
body { width: 1200px; height: 630px; overflow: hidden; background: ${PAPER}; color: ${INK}; }
main { position: relative; width: 1200px; height: 630px; }
h1 { position: absolute; inset: 40px auto auto 56px; margin: 0; font-family: "Londrina Solid"; font-weight: 900; font-size: 100px; text-transform: uppercase; }
h1 span { display: block; line-height: 0.92; white-space: nowrap; }
h1 i { display: inline-block; font-style: normal; }
img { position: absolute; inset: auto 24px 16px auto; width: 640px; }
p { position: absolute; inset: auto auto 50px 60px; margin: 0; font-family: "Cal Sans"; font-size: 64px; line-height: 1; letter-spacing: -0.01em; }
p svg { display: inline-block; height: 0.51em; width: auto; margin: 0 0.02em 0 0.06em; vertical-align: -0.01em; }
</style>
<main>
  <h1>${funkyHtml(HERO_LINES)}</h1>
  <img src="${scene}" alt="">
  <p>re<svg viewBox="10 1 12 30"><path d="${MARK_PATH}"/></svg>bots</p>
</main>`;
  const out = path.join(work, "og.png");
  screenshot(html, 1200, 630, out);
  run("magick", [
    out,
    "-strip",
    "-define",
    "png:compression-level=9",
    path.join(webPublic, "og.png"),
  ]);
};

const WEBP = ["-quality", "80", "-define", "webp:alpha-quality=90"];

// Illustrations drawn at more than one size get narrower copies next to the 1200px one the
// rebots-illustration skill writes, so a phone does not download the desktop file.
const SERVED_WIDTHS = { "hero-scene": [600, 900] };

const illustrationSizes = () => {
  for (const [slug, widths] of Object.entries(SERVED_WIDTHS)) {
    for (const width of widths) {
      run("magick", [
        path.join(illustrations, `${slug}.png`),
        "-resize",
        `${width}x`,
        ...WEBP,
        path.join(webPublic, `illustrations/${slug}-${width}.webp`),
      ]);
    }
  }
};

// The stop-motion strip of the one-key scene. The rebots-illustration skill redraws the
// master once per moment of the story (one-key-parts/, with --edit). A frame is the master
// with some zones taken from those drawings, so whatever a frame does not change is the
// same pixels in every frame and nothing drifts. The first frame is the master itself.
const SCENE = { width: 1536, height: 1024 };

// In pixels of the master. The zones tile the scene, and each cut crosses bare paper or the
// tube, and nothing else.
const ZONES = {
  // The robot that presses, the key and the foot of the tube.
  left: [
    [0, 0],
    [602, 0],
    [602, 563],
    [966, 563],
    [966, 1024],
    [0, 1024],
  ],
  loop: [
    [602, 0],
    [966, 0],
    [966, 563],
    [602, 563],
  ],
  // The end of the tube and the empty nozzle, without the puff beside it.
  nozzle: [
    [966, 0],
    [1228, 0],
    [1228, 462],
    [1085, 462],
    [1085, 375],
    [966, 375],
  ],
  // The air under the nozzle, where the ticket falls, and the robot that catches it.
  catcher: [
    [966, 375],
    [1085, 375],
    [1085, 462],
    [1228, 462],
    [1228, 0],
    [1536, 0],
    [1536, 1024],
    [966, 1024],
  ],
};

// The rising stretch of tube between the key and the loop, laid over `left` and `loop`.
const CLIMB = [
  [475, 290],
  [705, 290],
  [705, 335],
  [760, 335],
  [760, 450],
  [640, 548],
  [475, 548],
];

// The empty nozzle of every frame after the pop, from one drawing so it holds still.
const NOZZLE = "catch";

// The zones of each frame of ONE_KEY_FRAMES that differ from the master, and the drawing
// each comes from; `climb` is CLIMB.
const FRAMES = {
  pop: {},
  "fall-1": { nozzle: "fall-1", catcher: "fall-1" },
  "fall-2": { nozzle: NOZZLE, catcher: "fall-2" },
  catch: { nozzle: NOZZLE, catcher: "catch" },
  "hop-up": { nozzle: NOZZLE, catcher: "hop-up" },
  "hop-down": { nozzle: NOZZLE, catcher: "hop-down" },
  "tuck-1": { left: "let-go", nozzle: NOZZLE, catcher: "tuck-1" },
  "tuck-2": { left: "let-go", nozzle: NOZZLE, catcher: "tuck-2" },
  ready: { left: "ready", nozzle: NOZZLE, catcher: "ready" },
  press: { left: "press", nozzle: NOZZLE, catcher: "press" },
  "bulge-start": {
    left: "bulge-start",
    nozzle: NOZZLE,
    catcher: "bulge-start",
  },
  "bulge-climb": {
    climb: "bulge-climb",
    nozzle: NOZZLE,
    catcher: "bulge-climb",
  },
  "bulge-loop": { loop: "bulge-loop", nozzle: NOZZLE, catcher: "bulge-loop" },
  "bulge-end": { nozzle: "bulge-end", catcher: "bulge-end" },
};

// WebP stops at 16383 pixels a side.
const WEBP_MAX = 16_383;

const polygon = (points) =>
  `polygon ${points.map((point) => point.join(",")).join(" ")}`;

// `compose` DstIn keeps the picture inside the mask, DstOut outside it.
const through = (picture, zone, compose) => [
  "(",
  picture,
  zone,
  "-compose",
  compose,
  "-composite",
  ")",
];

const oneKeyMotion = () => {
  const unknown = ONE_KEY_FRAMES.filter(({ name }) => !(name in FRAMES));
  if (unknown.length > 0) {
    throw new Error(
      `No zones for ${unknown.map(({ name }) => name).join(", ")} in FRAMES.`
    );
  }
  if (ONE_KEY_FRAMES.length * ONE_KEY_FRAME_WIDTH > WEBP_MAX) {
    throw new Error("The strip is wider than a WebP can be.");
  }
  const master = path.join(illustrations, "one-key.png");

  // Soft at the edge, so a cut across the tube is a blend of two drawings of it. The zones
  // tile the scene and so do their blurred masks: a frame is each zone's drawing through
  // its mask, added up, with nothing of the master left along a cut.
  const mask = (name, points) => {
    const out = path.join(work, `zone-${name}.png`);
    run("magick", [
      "-size",
      `${SCENE.width}x${SCENE.height}`,
      "xc:black",
      "-fill",
      "white",
      "-draw",
      polygon(points),
      "-blur",
      "0x3",
      "-alpha",
      "copy",
      out,
    ]);
    return out;
  };
  const masks = Object.fromEntries(
    Object.entries(ZONES).map(([name, points]) => [name, mask(name, points)])
  );
  const climb = mask("climb", CLIMB);
  const drawing = (part) =>
    part ? path.join(illustrations, `one-key-parts/${part}.png`) : master;

  const frames = ONE_KEY_FRAMES.map(({ name }) => {
    const parts = FRAMES[name];
    const frame = path.join(work, `frame-${name}.png`);
    const [first, ...others] = Object.keys(ZONES).map((zone) =>
      through(drawing(parts[zone]), masks[zone], "DstIn")
    );
    run("magick", [
      ...first,
      ...others.flatMap((zone) => [...zone, "-compose", "Plus", "-composite"]),
      frame,
    ]);
    if (parts.climb) {
      run("magick", [
        ...through(frame, climb, "DstOut"),
        ...through(drawing(parts.climb), climb, "DstIn"),
        "-compose",
        "Plus",
        "-composite",
        frame,
      ]);
    }
    return frame;
  });

  run("magick", [
    ...frames,
    "-resize",
    `${ONE_KEY_FRAME_WIDTH}x`,
    "+append",
    "-quality",
    "64",
    "-define",
    "webp:alpha-quality=70",
    "-define",
    "webp:method=6",
    path.join(webPublic, ONE_KEY_STRIP),
  ]);
};

const TASKS = {
  icons: webIcons,
  desktop: desktopIcon,
  tray: trayImages,
  og: openGraph,
  sizes: illustrationSizes,
  motion: oneKeyMotion,
};

try {
  const asked = process.argv.slice(2);
  const unknown = asked.filter((name) => !(name in TASKS));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown asset: ${unknown.join(", ")}. Pick from ${Object.keys(TASKS).join(", ")}.`
    );
  }
  for (const name of asked.length > 0 ? asked : Object.keys(TASKS)) {
    TASKS[name]();
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
