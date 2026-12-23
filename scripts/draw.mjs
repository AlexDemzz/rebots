// What the scripts that draw images share: the brand's inks, its headline, and Chrome to render a page.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { funkyLayout } from "../apps/web/src/components/brand/funky-letters.ts";

export const CHROME =
  process.env.CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/** Where a script keeps what it draws on the way. It removes the folder when it is done. */
export const work = mkdtempSync(path.join(tmpdir(), "rebots-assets-"));

// sRGB values of the brand tokens in packages/ui/src/styles/globals.css.
export const YELLOW = "#ffde09";
export const INK = "#000000";
export const PAPER = "#f9f7ee";
export const CARD_DARK = "#1a1a1a";

export const run = (command, args) =>
  execFileSync(command, args, { stdio: "pipe", maxBuffer: 256 * 1024 * 1024 });

export const dataUri = (file, type) =>
  `data:${type};base64,${readFileSync(file).toString("base64")}`;

export const screenshot = (html, width, height, out) => {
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

// Drawn with the same rule as the FunkyHeadline component.
export const funkyHtml = (lines) =>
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

const londrina = createRequire(
  path.join(import.meta.dirname, "../packages/ui/package.json")
).resolve(
  "@fontsource/londrina-solid/files/londrina-solid-latin-900-normal.woff2"
);

/** The font of `funkyHtml`, for the page it is drawn on. The h1 only needs a place and a size. */
export const funkyCss = () => `
@font-face { font-family: "Londrina Solid"; font-weight: 900; src: url(${dataUri(londrina, "font/woff2")}) format("woff2"); }
h1 { margin: 0; font-family: "Londrina Solid"; font-weight: 900; line-height: 0.92; text-transform: uppercase; }
h1 span { display: block; line-height: 0.92; white-space: nowrap; }
h1 i { display: inline-block; font-style: normal; }`;
