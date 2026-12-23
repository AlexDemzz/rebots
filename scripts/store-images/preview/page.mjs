// A page of headless Chrome that draws one moment of a film at a time.

import { spawn } from "node:child_process";
import { once } from "node:events";
import { rmSync } from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { CHROME, work } from "../../draw.mjs";

const devToolsPort = async (browser) => {
  let log = "";
  for await (const chunk of browser.stderr) {
    log += chunk;
    const found = log.match(/ws:\/\/127\.0\.0\.1:(?<port>\d+)/u);
    if (found) {
      return found.groups.port;
    }
  }
  throw new Error(`Chrome quit:\n${log}`);
};

/** Opens `url`, whose `window.seek(time)` draws a moment, once it says it is ready. */
export const openPage = async (name, url, { width, height }) => {
  const profile = path.join(work, `film-${name}`);
  const browser = spawn(
    CHROME,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--hide-scrollbars",
      "--force-color-profile=srgb",
      "--disable-lcd-text",
      "--allow-file-access-from-files",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] }
  );
  // A run that fails takes its browsers with it.
  process.once("exit", () => browser.kill());
  const port = await devToolsPort(browser);
  const targets = await fetch(`http://127.0.0.1:${port}/json`);
  const pages = await targets.json();
  const socket = new WebSocket(
    pages.find(({ type }) => type === "page").webSocketDebuggerUrl
  );
  await once(socket, "open");

  let last = 0;
  const waiting = new Map();
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message);
    waiting.delete(message.id);
  });
  const send = async (method, params = {}) => {
    last += 1;
    const { promise, resolve } = Promise.withResolvers();
    waiting.set(last, resolve);
    socket.send(JSON.stringify({ id: last, method, params }));
    const { result, error } = await promise;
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

  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.enable");
  await send("Page.navigate", { url });
  await sleep(500);
  await evaluate("window.ready");

  return {
    frame: async (time) => {
      await evaluate(`window.seek(${time})`);
      const { data } = await send("Page.captureScreenshot", {
        format: "png",
        optimizeForSpeed: true,
      });
      return Buffer.from(data, "base64");
    },
    close: async () => {
      const gone = once(browser, "exit");
      browser.kill();
      await gone;
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
};
