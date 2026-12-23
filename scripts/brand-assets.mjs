// Renders the Re:bots raster assets from the mark and the riso artwork: icons, tray images, the macOS installer,
// the Open Graph images, the smaller widths of the illustrations served with `srcset` and the
// frame sheets of the stop-motion loops.
//
//   node scripts/brand-assets.mjs                 every asset
//   node scripts/brand-assets.mjs og sizes        only the ones named: icons, desktop, mobile, installer, tray, og, sizes, motion
//   node scripts/brand-assets.mjs motion:plug-in  one stop-motion loop
//   node scripts/brand-assets.mjs og:og-download  one Open Graph image
//
// Needs Google Chrome (CHROME_PATH overrides the macOS default) and ImageMagick's `magick`.
// The illustrations themselves come from the rebots-illustration skill.

import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { funkyLayout } from "../apps/web/src/components/brand/funky-letters.ts";
import { ACCENT_BOT_LOOP } from "../apps/web/src/components/landing/accent-bot-motion.ts";
import { HERO_LINES } from "../apps/web/src/components/landing/hero-lines.ts";
import { ONE_KEY_LOOP } from "../apps/web/src/components/landing/one-key-motion.ts";
import {
  CONNECT_LINES,
  DOWNLOAD_LINES,
} from "../apps/web/src/components/landing/page-lines.ts";
import { PLUG_IN_LOOP } from "../apps/web/src/components/landing/plug-in-motion.ts";
import { MARK_PATH } from "../packages/client/src/mark-path.ts";
import {
  WORDMARK_LETTERS,
  WORDMARK_MARK,
  WORDMARK_VIEW_BOX,
} from "../packages/client/src/wordmark-path.ts";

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
const CARD_DARK = "#1a1a1a";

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

/** A color the way Icon Composer writes it, with channels from 0 to 1. */
const iconColor = (hex) => {
  const channels = [1, 3, 5].map((start) =>
    (Number.parseInt(hex.slice(start, start + 2), 16) / 255).toFixed(5)
  );
  return { solid: `srgb:${channels.join(",")},1.00000` };
};

const lightAndDark = (light, dark) => [
  { value: iconColor(light) },
  { appearance: "dark", value: iconColor(dark) },
];

// The icon of the macOS app, as an Icon Composer document. A Mac set to dark icons darkens the
// ground of a plain picture and keeps the black mark on it, so this one says what dark looks
// like. macOS cuts the shape itself.
const macIcon = () => {
  const document = path.join(desktop, "resources/icon.icon");
  mkdirSync(path.join(document, "Assets"), { recursive: true });
  writeFileSync(
    path.join(document, "Assets/mark.svg"),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">${markIn(1024, 0.62)}</svg>\n`
  );
  const icon = {
    "fill-specializations": lightAndDark(YELLOW, CARD_DARK),
    groups: [
      {
        layers: [
          {
            "fill-specializations": [
              ...lightAndDark(INK, YELLOW),
              // Also the clear icons. They only keep how bright a layer is: ink would vanish.
              { appearance: "tinted", value: iconColor("#ffffff") },
            ],
            glass: false,
            "image-name": "mark.svg",
            name: "mark",
          },
        ],
        shadow: { kind: "none", opacity: 0.5 },
        specular: false,
        translucency: { enabled: false, value: 0.5 },
      },
    ],
    "supported-platforms": { squares: ["macOS"] },
  };
  writeFileSync(
    path.join(document, "icon.json"),
    `${JSON.stringify(icon, null, 2)}\n`
  );
};

const desktopIcon = () => {
  macIcon();
  // macOS icon grid: an 824px tile centered on a 1024px canvas, with its own soft shadow.
  const size = 824;
  const html = `<div style="width:1024px;height:1024px;display:grid;place-items:center"><div style="border-radius:${size * SQUIRCLE}px;overflow:hidden;box-shadow:0 0 0 1px rgb(0 0 0 / 0.08),0 12px 24px rgb(0 0 0 / 0.24)">${tile({ size, corner: 0, mark: 0.62 })}</div></div>`;
  const out = path.join(work, "desktop.png");
  screenshot(html, 1024, 1024, out);
  resize(out, "1024x1024", path.join(desktop, "resources/icon.png"));
};

/** The mark alone, on nothing. */
const markOnly = (size, ratio, fill) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${markIn(size, ratio, fill)}</svg>`;

const mobileImages = () => {
  const images = path.join(root, "apps/mobile/assets/images");
  mkdirSync(images, { recursive: true });
  const icon = path.join(work, "mobile-icon.png");
  screenshot(tile({ size: 1024, corner: 0, mark: 0.58 }), 1024, 1024, icon);
  // The App Store refuses an icon with an alpha channel.
  run("magick", [
    icon,
    "-alpha",
    "off",
    "-strip",
    path.join(images, "icon.png"),
  ]);

  const layers = {
    // Android shows the middle two thirds of an adaptive icon, whatever its shape.
    "adaptive-icon": [1024, 0.4, INK],
    "adaptive-icon-monochrome": [1024, 0.4, INK],
    "splash-icon": [512, 0.9, INK],
    "splash-icon-dark": [512, 0.9, PAPER],
    // Android reads only the alpha of a notification icon.
    "notification-icon": [96, 0.88, "#ffffff"],
  };
  for (const [name, [size, ratio, fill]] of Object.entries(layers)) {
    const out = path.join(work, `${name}.png`);
    screenshot(markOnly(size, ratio, fill), size, size, out);
    resize(out, `${size}x${size}`, path.join(images, `${name}.png`));
  }

  // The platforms' logos as bitmaps the app tints: a phone draws a list of these for less than
  // it would a list of SVGs. Only their alpha counts.
  const logos = path.join(images, "logos");
  mkdirSync(logos, { recursive: true });
  const webLogos = path.join(webPublic, "logos");
  for (const file of readdirSync(webLogos)) {
    const name = path.basename(file, ".svg");
    const logo = dataUri(path.join(webLogos, file), "image/svg+xml");
    const out = path.join(work, `logo-${name}.png`);
    screenshot(
      `<img src="${logo}" style="width:384px;height:384px;object-fit:contain">`,
      384,
      384,
      out
    );
    resize(out, "108x108", path.join(logos, `${name}.png`));
  }
};

// The released colon of the brand motion: the bridge is gone and each drop sits 3.3 units further out.
const RELEASED_DROPS =
  '<circle cx="16" cy="3.4" r="5.5"/><circle cx="16" cy="28.6" r="5.5"/>';

// The tray takes the foreground colour of the theme around it. macOS tints the ink template
// itself; Windows and Linux get it as is on a light bar and the paper copy on a dark one.
const trayImages = () => {
  const states = {
    trayWaiting: `<path d="${MARK_PATH}"/>`,
    trayIdle: RELEASED_DROPS,
  };
  const foregrounds = { Template: INK, OnDark: PAPER };
  for (const [state, shape] of Object.entries(states)) {
    for (const [suffix, fill] of Object.entries(foregrounds)) {
      const name = `${state}${suffix}`;
      const big = path.join(work, `${name}.png`);
      screenshot(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 -5 28 42" width="240" height="360" fill="${fill}">${shape}</svg>`,
        240,
        360,
        big
      );
      resize(big, "12x18", path.join(desktop, `static/${name}.png`));
      resize(big, "24x36", path.join(desktop, `static/${name}@2x.png`));
    }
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

// One image per page that has its own, served as <name>.png. `font` is the size of a headline
// line at scale 1, and `width`, `right` and `bottom` place the scene, all in pixels.
const OPEN_GRAPH = {
  og: {
    lines: HERO_LINES,
    font: 100,
    scene: { slug: "hero-scene", width: 640, right: 24, bottom: 16 },
  },
  "og-download": {
    lines: DOWNLOAD_LINES,
    font: 128,
    scene: { slug: "og-download", width: 610, right: -30, bottom: 10 },
  },
  "og-connect": {
    lines: CONNECT_LINES,
    font: 136,
    scene: { slug: "plug-in", width: 690, right: 24, bottom: 16 },
  },
};

const drawOpenGraph = (name) => {
  const { lines, font, scene: art } = OPEN_GRAPH[name];
  const require = createRequire(path.join(root, "packages/ui/package.json"));
  const londrina = dataUri(
    require.resolve("@fontsource/londrina-solid/files/londrina-solid-latin-900-normal.woff2"),
    "font/woff2"
  );
  const sceneFile = path.join(work, `${name}-scene.png`);
  resize(
    path.join(illustrations, `${art.slug}.png`),
    `${art.width * 2}x`,
    sceneFile
  );
  const scene = dataUri(sceneFile, "image/png");
  const html = `<style>
@font-face { font-family: "Londrina Solid"; font-weight: 900; src: url(${londrina}) format("woff2"); }
body { width: 1200px; height: 630px; overflow: hidden; background: ${PAPER}; color: ${INK}; }
main { position: relative; width: 1200px; height: 630px; }
h1 { position: absolute; inset: 40px auto auto 56px; margin: 0; font-family: "Londrina Solid"; font-weight: 900; font-size: ${font}px; text-transform: uppercase; }
h1 span { display: block; line-height: 0.92; white-space: nowrap; }
h1 i { display: inline-block; font-style: normal; }
img { position: absolute; inset: auto ${art.right}px ${art.bottom}px auto; width: ${art.width}px; }
svg { position: absolute; inset: auto auto 50px 60px; height: 46px; width: auto; }
</style>
<main>
  <h1>${funkyHtml(lines)}</h1>
  <img src="${scene}" alt="">
  <svg viewBox="${WORDMARK_VIEW_BOX}"><path d="${WORDMARK_LETTERS}"/><path transform="${WORDMARK_MARK}" d="${MARK_PATH}"/></svg>
</main>`;
  const out = path.join(work, `${name}.png`);
  screenshot(html, 1200, 630, out);
  run("magick", [
    out,
    // A few flat inks fit a palette, at a third of the weight.
    "-dither",
    "None",
    "-colors",
    "256",
    "-strip",
    "-define",
    "png:compression-level=9",
    `PNG8:${path.join(webPublic, `${name}.png`)}`,
  ]);
};

// `og` draws every image; `og:<name>` draws one.
const openGraph = (name) => {
  if (name && !(name in OPEN_GRAPH)) {
    throw new Error(
      `No Open Graph image ${name}. Pick from ${Object.keys(OPEN_GRAPH).join(", ")}.`
    );
  }
  for (const image of name ? [name] : Object.keys(OPEN_GRAPH)) {
    drawOpenGraph(image);
  }
};

const WEBP = ["-quality", "80", "-define", "webp:alpha-quality=90"];

// Illustrations drawn at more than one size get narrower copies next to the 1200px one the
// rebots-illustration skill writes, so a phone does not download the desktop file.
const SERVED_WIDTHS = {
  "hero-scene": [600, 900],
  "night-booth": [800],
  "bots-arrive": [800],
  "sorting-hall": [800],
};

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

// The stop-motion loops. The rebots-illustration skill redraws a scene's master once per
// moment of its story (<slug>-parts/, with --edit). A frame is the master with some zones
// taken from those drawings, so whatever a frame does not change is the same pixels in
// every frame and nothing drifts. One frame of each loop is the master itself.
//
// Zones are in pixels of the master. They tile the scene, and each cut crosses bare paper
// or one simple object. A frame names, for each zone it changes, the drawing in
// <slug>-parts/ it takes that zone from; every other zone comes from the master. A patch is
// a polygon laid over the zones, for a stretch that crosses them. A zone can also take a
// drawing turned by `turn` degrees about a pivot, and `shift` moves the whole frame by
// [x, y] pixels, for a scene that bobs as one piece.

// The empty nozzle of every one-key frame after the pop, from one drawing so it holds still.
const NOZZLE = "catch";

// The three robots of plug-in act left of a cut through the switchboard, between its third
// and fourth columns of sockets; right of it the board and the two cables plugged in from
// the start always come from the master.
const plugged = (part) => ({ stage: part });

// The robot of accent-bot rides up and down as one piece, a full bob per cycle.
const BOB = [0, -14, -24, -28, -24, -14, 0, 14, 24, 28, 24, 14];
const ride = (frame, parts) => ({ ...parts, shift: [0, BOB[frame]] });
// The antenna leans to the viewer's left or right, turning on its base.
const lean = (turn) => ({ turn, about: [440, 190] });
const LEFT = lean(-8);
const RIGHT = lean(8);

const SCENES = {
  "one-key": {
    quality: 62,
    loop: ONE_KEY_LOOP,
    zones: {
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
    },
    patches: {
      // The rising stretch of tube between the key and the loop.
      climb: [
        [475, 290],
        [705, 290],
        [705, 335],
        [760, 335],
        [760, 450],
        [640, 548],
        [475, 548],
      ],
    },
    frames: {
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
      "bulge-loop": {
        loop: "bulge-loop",
        nozzle: NOZZLE,
        catcher: "bulge-loop",
      },
      "bulge-end": { nozzle: "bulge-end", catcher: "bulge-end" },
    },
  },
  "plug-in": {
    quality: 38,
    loop: PLUG_IN_LOOP,
    zones: {
      stage: [
        [0, 0],
        [1128, 0],
        [1128, 1024],
        [0, 1024],
      ],
      board: [
        [1128, 0],
        [1536, 0],
        [1536, 1024],
        [1128, 1024],
      ],
    },
    frames: {
      push: {},
      spark: plugged("spark-a"),
      "middle-winds-up": plugged("windup-b"),
      "middle-throws": plugged("throw-b-1"),
      "middle-arrives": plugged("throw-b-2"),
      "middle-lands": plugged("land-b"),
      "small-winds-up": plugged("windup-c"),
      "small-throws": plugged("throw-c-1"),
      "small-arrives": plugged("throw-c-2"),
      "small-lands": plugged("land-c"),
      flick: plugged("flick"),
      pop: plugged("pop-1"),
      "spring-back": plugged("spring-1"),
      reach: plugged("spring-2"),
      catch: plugged("catch"),
    },
  },
  "accent-bot": {
    loop: ACCENT_BOT_LOOP,
    zones: {
      // The antenna above the head, which wobbles on its base.
      antenna: [
        [360, 0],
        [525, 0],
        [525, 184],
        [360, 184],
      ],
      // The head, the body and the waving arm with its motion lines.
      robot: [
        [0, 0],
        [360, 0],
        [360, 184],
        [525, 184],
        [525, 0],
        [1024, 0],
        [1024, 430],
        [735, 560],
        [708, 650],
        [706, 700],
        [690, 745],
        [570, 748],
        [530, 775],
        [395, 770],
        [360, 745],
        [262, 752],
        [250, 735],
        [246, 690],
        [262, 664],
        [298, 655],
        [300, 595],
        [0, 560],
      ],
      // The whole ticket, cut around the robot's hand and legs.
      ticket: [
        [0, 560],
        [300, 595],
        [298, 655],
        [262, 664],
        [246, 690],
        [250, 735],
        [262, 752],
        [360, 745],
        [395, 770],
        [530, 775],
        [570, 748],
        [690, 745],
        [706, 700],
        [708, 650],
        [735, 560],
        [1024, 430],
        [1024, 1024],
        [0, 1024],
      ],
    },
    frames: {
      ride: ride(0, {}),
      "out-1": ride(1, { robot: "wave-out", ticket: "front-up" }),
      "out-2": ride(2, {
        robot: "wave-out",
        antenna: RIGHT,
        ticket: "front-up",
      }),
      "back-1": ride(3, { antenna: RIGHT, ticket: "back-up" }),
      "in-1": ride(4, { robot: "wave-in", ticket: "back-up" }),
      "in-2": ride(5, { robot: "wave-in", antenna: LEFT }),
      "back-2": ride(6, { antenna: LEFT, ticket: "front-down" }),
      "big-1": ride(7, { robot: "big-wave-2", ticket: "front-down" }),
      "big-2": ride(8, {
        robot: "big-wave-2",
        antenna: LEFT,
        ticket: "back-down",
      }),
      "big-3": ride(9, { robot: "wave-out", ticket: "back-down" }),
      "back-3": ride(10, { antenna: RIGHT }),
      "in-3": ride(11, { robot: "wave-in" }),
    },
  },
};

// Some mobile GPUs refuse a texture past 8192 pixels a side, and WebP stops at 16383.
const SHEET_LIMIT = 8192;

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

const sceneMotion = (slug) => {
  const {
    loop,
    zones,
    patches = {},
    frames: recipes,
    quality = 64,
  } = SCENES[slug];
  const unknown = loop.frames.filter(({ name }) => !(name in recipes));
  if (unknown.length > 0) {
    throw new Error(
      `No zones for ${unknown.map(({ name }) => name).join(", ")} in ${slug}.`
    );
  }
  const master = path.join(illustrations, `${slug}.png`);
  const [width, height] = run("magick", [
    "identify",
    "-format",
    "%w %h",
    master,
  ])
    .toString()
    .split(" ")
    .map(Number);
  const frameHeight = Math.round((loop.frameWidth * height) / width);
  if (
    loop.columns * loop.frameWidth > SHEET_LIMIT ||
    loop.rows * frameHeight > SHEET_LIMIT
  ) {
    throw new Error(`The sheet of ${slug} is larger than a GPU takes.`);
  }

  // Soft at the edge, so a cut is a blend of two drawings of what it crosses. The zones
  // tile the scene and so do their blurred masks: a frame is each zone's drawing through
  // its mask, added up, with nothing of the master left along a cut.
  const mask = (name, points) => {
    const out = path.join(work, `${slug}-zone-${name}.png`);
    run("magick", [
      "-size",
      `${width}x${height}`,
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
  const zoneMasks = Object.fromEntries(
    Object.entries(zones).map(([name, points]) => [name, mask(name, points)])
  );
  const patchMasks = Object.fromEntries(
    Object.entries(patches).map(([name, points]) => [name, mask(name, points)])
  );
  const file = (part) =>
    part ? path.join(illustrations, `${slug}-parts/${part}.png`) : master;
  // A zone turned on a pivot, as a stop-motion puppet turns a part between shots.
  const drawing = (source) => {
    if (typeof source !== "object") {
      return file(source);
    }
    const { part, turn, about } = source;
    const out = path.join(work, `${slug}-${part ?? "master"}-${turn}.png`);
    run("magick", [
      file(part),
      "-background",
      "none",
      "-virtual-pixel",
      "transparent",
      "-distort",
      "SRT",
      `${about.join(",")} 1 ${turn}`,
      out,
    ]);
    return out;
  };

  const frames = loop.frames.map(({ name }) => {
    const { shift, ...parts } = recipes[name];
    const frame = path.join(work, `${slug}-frame-${name}.png`);
    const [first, ...others] = Object.keys(zones).map((zone) =>
      through(drawing(parts[zone]), zoneMasks[zone], "DstIn")
    );
    run("magick", [
      ...first,
      ...others.flatMap((zone) => [...zone, "-compose", "Plus", "-composite"]),
      frame,
    ]);
    for (const [patch, part] of Object.entries(parts)) {
      if (patch in patchMasks) {
        run("magick", [
          ...through(frame, patchMasks[patch], "DstOut"),
          ...through(drawing(part), patchMasks[patch], "DstIn"),
          "-compose",
          "Plus",
          "-composite",
          frame,
        ]);
      }
    }
    if (shift) {
      run("magick", [
        frame,
        "-background",
        "none",
        "-virtual-pixel",
        "transparent",
        "-distort",
        "SRT",
        `0,0 1 0 ${shift.join(",")}`,
        frame,
      ]);
    }
    return frame;
  });

  // Row by row, the last row filled out with empty cells.
  const cell = `${loop.frameWidth}x${frameHeight}`;
  const rows = Array.from({ length: loop.rows }, (_, row) => {
    const cells = frames.slice(row * loop.columns, (row + 1) * loop.columns);
    return [
      "(",
      ...cells.flatMap((image) => ["(", image, "-resize", cell, ")"]),
      ...Array.from({ length: loop.columns - cells.length }, () => [
        "(",
        "-size",
        cell,
        "xc:none",
        ")",
      ]).flat(),
      "+append",
      ")",
    ];
  });
  run("magick", [
    ...rows.flat(),
    "-background",
    "none",
    "-append",
    "-quality",
    String(quality),
    "-define",
    "webp:alpha-quality=70",
    "-define",
    "webp:method=6",
    path.join(webPublic, loop.sheet),
  ]);
};

// `motion` draws every loop; `motion:<slug>` draws one.
const motion = (slug) => {
  if (slug && !(slug in SCENES)) {
    throw new Error(
      `No loop for ${slug}. Pick from ${Object.keys(SCENES).join(", ")}.`
    );
  }
  for (const name of slug ? [slug] : Object.keys(SCENES)) {
    sceneMotion(name);
  }
};

// The window of the .dmg. Finder draws the app and the Applications folder over it, where `dmg.contents`
// in apps/desktop/package.json puts them: the rope starts under the app, and the robot walks to the folder.
const INSTALLER = { width: 720, height: 460 };

const INSTALLER_LINES = ["Drag it in."];

const installerBackground = () => {
  const { width, height } = INSTALLER;
  const require = createRequire(path.join(root, "apps/web/package.json"));
  const londrina = dataUri(
    require.resolve("@fontsource/londrina-solid/files/londrina-solid-latin-900-normal.woff2"),
    "font/woff2"
  );
  const scene = dataUri(path.join(illustrations, "installer.png"), "image/png");
  const sheet = path.join(work, "installer@2x.png");
  screenshot(
    `<style>
@font-face { font-family: "Londrina Solid"; font-weight: 900; src: url(${londrina}) format("woff2"); }
body { zoom: 2; }
main { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; background: ${PAPER}; color: ${INK}; }
h1 { position: absolute; inset: 28px auto auto 40px; margin: 0; font: 900 76px/0.92 "Londrina Solid"; text-transform: uppercase; }
h1 span { display: block; white-space: nowrap; }
h1 i { display: inline-block; font-style: normal; }
img { position: absolute; left: 150px; top: 142px; width: 380px; }
</style><main><h1>${funkyHtml(INSTALLER_LINES)}</h1><img src="${scene}"></main>`,
    width * 2,
    height * 2,
    sheet
  );
  const resources = path.join(desktop, "resources");
  resize(sheet, `${width * 2}x`, path.join(resources, "installer@2x.png"));
  resize(sheet, `${width}x`, path.join(resources, "installer.png"));
};

const TASKS = {
  icons: webIcons,
  desktop: desktopIcon,
  mobile: mobileImages,
  installer: installerBackground,
  tray: trayImages,
  og: openGraph,
  sizes: illustrationSizes,
  motion,
};

try {
  const asked = process.argv.slice(2).map((arg) => arg.split(":"));
  const unknown = asked.filter(([name]) => !(name in TASKS));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown asset: ${unknown.map(([name]) => name).join(", ")}. Pick from ${Object.keys(TASKS).join(", ")}.`
    );
  }
  for (const [name, option] of asked.length > 0
    ? asked
    : Object.keys(TASKS).map((task) => [task])) {
    TASKS[name](option);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
