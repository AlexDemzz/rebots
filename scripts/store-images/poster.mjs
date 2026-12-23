// Puts a captured screen in its device, on a poster in the register of the landing.

import path from "node:path";

import {
  dataUri,
  funkyCss,
  funkyHtml,
  INK,
  PAPER,
  run,
  screenshot,
  work,
  YELLOW,
} from "../draw.mjs";

const GROUNDS = { yellow: YELLOW, paper: PAPER };

// The iPhone's island is not in what a simulator captures. In points of a 440-point screen.
const ISLAND = `<b style="position:absolute;left:35.8%;top:1.46%;width:28.4%;height:3.87%;border-radius:999px;background:${INK}"></b>`;

/** Draws the poster of `scene` for `device` from the PNG `screen`, into `out`. */
export const drawPoster = ({ device, scene, screen, out }) => {
  const { width, height, font, screen: screenWidth } = device.poster;
  const { ground, lines } = scene;
  const unit = Math.min(width, height) / 100;
  const line = unit * 0.55;
  const bezel = unit * 1.5;
  const shell = unit * 0.75;
  const corner = screenWidth * device.corner;
  const margin = unit * 6.5;

  const page = path.join(work, "poster.png");
  screenshot(
    `<style>${funkyCss()}
main { display: flex; flex-direction: column; align-items: center; box-sizing: border-box; padding-bottom: ${margin}px; width: ${width}px; height: ${height}px; overflow: hidden; background: ${GROUNDS[ground]}; color: ${INK}; }
h1 { margin: auto; font-size: ${font}px; text-align: center; }
h1 span { margin-left: 0 !important; }
.device { flex: none; padding: ${shell}px; border: ${line}px solid ${INK}; border-radius: ${corner + bezel + shell + line}px; background: ${ground === "paper" ? YELLOW : PAPER}; box-shadow: ${unit * 1.7}px ${unit * 1.7}px 0 ${INK}; }
.bezel { position: relative; padding: ${bezel}px; border-radius: ${corner + bezel}px; background: ${INK}; }
.screen { position: relative; overflow: hidden; border-radius: ${corner}px; }
.screen img { width: ${screenWidth}px; }
</style>
<main>
  <h1>${funkyHtml(lines)}</h1>
  <div class="device">
    <div class="bezel"><div class="screen"><img src="${dataUri(screen, "image/png")}" alt="">${device.island ? ISLAND : ""}</div></div>
  </div>
</main>`,
    width,
    height,
    page
  );
  // Both stores refuse an alpha channel.
  run("magick", [
    page,
    "-alpha",
    "off",
    "-strip",
    "-define",
    "png:color-type=2",
    "-define",
    "png:compression-level=9",
    out,
  ]);
  const size = run("magick", ["identify", "-format", "%wx%h", out]).toString();
  if (size !== `${width}x${height}`) {
    throw new Error(`${out} is ${size}, not ${width}x${height}`);
  }
};
