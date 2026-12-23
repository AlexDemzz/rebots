// Draws the film frame by frame in headless Chromium and encodes it with ffmpeg.
//
//   node apps/web/video/render.mjs              the film, out/rebots-launch.mp4
//   node apps/web/video/render.mjs --scene wheel 4.5    one scene alone, out/wheel.mp4
//   node apps/web/video/render.mjs --cut short  the cut of cues.short.json, out/rebots-launch-short.mp4
//   node apps/web/video/render.mjs --cut phone  the same with the iPhone app, out/rebots-launch-phone.mp4
//   node apps/web/video/render.mjs --cut mobile the upright film, out/rebots-launch-mobile.mp4
//   node apps/web/video/render.mjs 1.5 12 23    stills at these seconds, out/stills/
//
// The soundtrack comes from soundtrack.py, which reads the same cues.json.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { createServer } from "vite";

const WORKERS = 4;
const asked = process.argv.slice(2);
const cut = asked[0] === "--cut" ? asked[1] : null;
// The upright cut is the App Store's preview: 30 frames a second, 886 by 1920, H.264 level 4.
const upright = cut === "mobile";
const FPS = upright ? 30 : 60;
const [WIDTH, HEIGHT] = upright ? [1080, 2340] : [1920, 1080];
const here = import.meta.dirname;
const out = path.join(here, "out");
const chromium = process.env.CHROMIUM ?? "chromium";

const openPage = async (index, url) => {
  const profile = path.join(tmpdir(), `rebots-film-${process.pid}-${index}`);
  const browser = spawn(
    chromium,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      `--window-size=${WIDTH},${HEIGHT}`,
      "--hide-scrollbars",
      "--force-color-profile=srgb",
      "--disable-checker-imaging",
      "--disable-lcd-text",
      "--font-render-hinting=none",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] }
  );
  let log = "";
  const { promise: listening, resolve, reject } = Promise.withResolvers();
  browser.on("exit", () => reject(new Error(`Chromium quit:\n${log}`)));
  browser.stderr.on("data", (chunk) => {
    log += chunk;
    const found = log.match(/ws:\/\/127\.0\.0\.1:(?<port>\d+)/u);
    if (found) {
      resolve(found.groups.port);
    }
  });
  const port = await listening;
  const targets = await fetch(`http://127.0.0.1:${port}/json`);
  const pages = await targets.json();
  const page = pages.find(({ type }) => type === "page");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await once(socket, "open");

  let id = 0;
  const waiting = new Map();
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === "Runtime.exceptionThrown") {
      console.error(message.params.exceptionDetails.exception?.description);
    }
    waiting.get(message.id)?.(message);
    waiting.delete(message.id);
  });
  const send = async (method, params = {}) => {
    id += 1;
    const mine = id;
    const { promise: answer, resolve: settle } = Promise.withResolvers();
    waiting.set(mine, settle);
    socket.send(JSON.stringify({ id: mine, method, params }));
    const { result, error } = await answer;
    if (error) {
      throw new Error(`${method}: ${error.message}`);
    }
    return result;
  };
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description);
    }
    return result.value;
  };

  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.navigate", { url });
  const deadline = performance.now() + 40_000;
  while (
    !(await evaluate("document.documentElement?.dataset.ready === 'true'"))
  ) {
    if (performance.now() > deadline) {
      throw new Error("The film never got ready");
    }
    await sleep(100);
  }
  return {
    frame: async (time) => {
      if (await evaluate(`window.seek(${time})`)) {
        await sleep(250);
      }
      const { data } = await send("Page.captureScreenshot", {
        format: "png",
        optimizeForSpeed: true,
      });
      return Buffer.from(data, "base64");
    },
    evaluate,
    close: async () => {
      browser.removeAllListeners("exit");
      const gone = once(browser, "exit");
      browser.kill();
      await gone;
      await rm(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
};

const ffmpeg = (args, stdin = "ignore") => {
  const child = spawn("ffmpeg", ["-v", "error", "-y", ...args], {
    stdio: [stdin, "inherit", "inherit"],
  });
  const finish = async () => {
    const [code] = await once(child, "exit");
    if (code) {
      throw new Error(`ffmpeg failed: ${args.join(" ")}`);
    }
  };
  const done = finish();
  return { child, done };
};

const drawFilm = async (url, { name, length, sound }) => {
  const total = Math.round(length * FPS);
  const parts = Array.from({ length: WORKERS }, (_, index) => ({
    index,
    from: Math.round((total * index) / WORKERS),
    to: Math.round((total * (index + 1)) / WORKERS),
    file: path.join(out, `part-${index}.mkv`),
  }));
  await Promise.all(
    parts.map(async ({ index, from, to, file }) => {
      const page = await openPage(index, url);
      const { child, done } = ffmpeg(
        [
          "-f",
          "image2pipe",
          "-c:v",
          "png",
          "-r",
          String(FPS),
          "-i",
          "-",
          "-c:v",
          "libx264rgb",
          "-qp",
          "0",
          "-preset",
          "ultrafast",
          "-threads",
          "2",
          file,
        ],
        "pipe"
      );
      for (let frame = from; frame < to; frame += 1) {
        if (!child.stdin.write(await page.frame(frame / FPS))) {
          await once(child.stdin, "drain");
        }
      }
      child.stdin.end();
      await Promise.all([done, page.close()]);
    })
  );

  const list = path.join(out, "parts.txt");
  await writeFile(list, parts.map(({ file }) => `file '${file}'\n`).join(""));
  const audio = existsSync(sound)
    ? ["-i", sound, "-c:a", "aac", "-b:a", "256k", "-shortest"]
    : [];
  const film = path.join(out, `${name}.mp4`);
  await ffmpeg([
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    list,
    ...audio,
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-preset",
    "medium",
    ...(upright
      ? "-profile:v high -level 4.0 -maxrate 12M -bufsize 12M".split(" ")
      : []),
    "-vf",
    `scale=${upright ? "886:1920:flags=lanczos:" : ""}out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    "-colorspace",
    "bt709",
    "-color_primaries",
    "bt709",
    "-color_trc",
    "bt709",
    "-movflags",
    "+faststart",
    film,
  ]).done;
  await Promise.all(
    [list, ...parts.map(({ file }) => file)].map((file) => rm(file))
  );
  console.log(film);
};

const drawStills = async (url, times) => {
  await mkdir(path.join(out, "stills"), { recursive: true });
  const page = await openPage(0, url);
  for (const time of times) {
    const file = path.join(
      out,
      "stills",
      `${time.toFixed(2).padStart(5, "0")}.png`
    );
    await writeFile(file, await page.frame(time));
  }
  await page.close();
};

await mkdir(out, { recursive: true });
const server = await createServer({
  configFile: path.join(here, "vite.config.ts"),
});
await server.listen();
const scene = asked[0] === "--scene" ? asked[1] : null;
const suffix = cut ? `-${cut}` : "";
const url = `http://localhost:${server.config.server.port}/?render${scene ? `&scene=${scene}` : ""}${cut ? `&cut=${cut}` : ""}`;
const numbers = asked.slice(scene || cut ? 2 : 0).map(Number);
try {
  if (scene) {
    const [length, ...times] = numbers;
    await (times.length
      ? drawStills(url, times)
      : drawFilm(url, {
          name: scene,
          length,
          sound: path.join(out, `${scene}.wav`),
        }));
  } else if (numbers.length) {
    await drawStills(url, numbers);
  } else {
    const { duration } = JSON.parse(
      readFileSync(path.join(here, `cues${cut ? `.${cut}` : ""}.json`))
    );
    await drawFilm(url, {
      name: `rebots-launch${suffix}`,
      length: duration,
      sound: path.join(out, `soundtrack${suffix}.wav`),
    });
  }
} finally {
  await server.close();
}
