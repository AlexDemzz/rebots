// @vitest-environment jsdom
import { setTimeout } from "node:timers/promises";
import { gunzipSync } from "node:zlib";

import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

/** Put wherever someone's words or an id could be. It must never be in what is sent. */
const MARKER = "Zanzibar";
const KEY = "phc_test";
const SITE = "http://localhost:3000";

interface Sent {
  event: string;
  properties: Record<string, unknown>;
}

/** Stands in for the network, so nothing leaves this computer. */
const requests: unknown[] = [];

const readBody = async (body: unknown) => {
  const buffer = await new Response(body as BodyInit).arrayBuffer();
  const bytes = Buffer.from(buffer);
  return (bytes[0] === 0x1f ? gunzipSync(bytes) : bytes).toString();
};

/** The reports that left, once all that was on its way is gone. */
const reports = async (): Promise<Sent[]> => {
  await setTimeout(50);
  const bodies = await Promise.all(requests.map(readBody));
  return bodies
    .flatMap((body): Sent[] => JSON.parse(body).batch)
    .filter(({ event }) => event === "$exception");
};

const load = async () => {
  vi.resetModules();
  window.history.replaceState(null, "", `/sources/${MARKER}?item=${MARKER}`);
  const [crashes, consent, analytics] = await Promise.all([
    import("./crash-reports"),
    import("./crash-consent"),
    import("./posthog"),
  ]);
  return { ...crashes, ...consent, ...analytics };
};

const openPage = async () => {
  const page = await load();
  page.startCrashReports(KEY);
  await vi.dynamicImportSettled();
  await setTimeout(50);
  return page;
};

const failure = (message = `"${MARKER}" is not a function`) => {
  const error = new TypeError(message);
  error.stack = [
    `TypeError: ${message}`,
    `    at openAsk (${SITE}/assets/inbox-B1x_2.js:1:200)`,
    `    at ${MARKER} (https://${MARKER}.test/widget.js:3:4)`,
    `    at ${SITE}/sources/${MARKER}:5:6`,
  ].join("\n");
  return error;
};

/** An error nobody caught, told as a browser tells it to the listener PostHog put there. */
const crash = (error: Error) =>
  window.onerror?.(error.message, "", 0, 0, error);

describe("crash reports", () => {
  beforeAll(async () => {
    await import("posthog-js");
  });

  beforeEach(() => {
    requests.length = 0;
    localStorage.clear();
    sessionStorage.clear();
    // Without the client of the page before this one.
    vi.stubGlobal("onerror", null);
    vi.stubGlobal("fetch", (_url: string, { body }: RequestInit = {}) => {
      requests.push(body);
      return Promise.resolve(Response.json({ status: 1 }));
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the kind of an error and its place in our code, and none of the words around it", async () => {
    await openPage();
    crash(failure());

    const [report, ...others] = await reports();

    expect(others).toHaveLength(0);
    expect(report?.properties).toMatchObject({
      app: "web",
      $pathname: "/sources/:id",
      $process_person_profile: false,
      $exception_list: [
        {
          type: "TypeError",
          value: "TypeError",
          stacktrace: {
            frames: [
              {
                filename: `${SITE}/assets/inbox-B1x_2.js`,
                function: "openAsk",
                lineno: 1,
                colno: 200,
              },
            ],
          },
        },
      ],
    });
    expect(JSON.stringify(report)).not.toContain(MARKER);
    expect(Object.keys({ ...localStorage, ...sessionStorage })).toHaveLength(0);
    expect(document.cookie).toBe("");
  });

  it("sends what a boundary caught while the page was still starting", async () => {
    const page = await load();
    void page.captureCrash(failure(), { call: "items.answer" });
    page.startCrashReports(KEY);

    await expect(reports()).resolves.toMatchObject([
      { properties: { call: "items.answer" } },
    ]);
  });

  it("leaves out the network and the code of others", async () => {
    await openPage();
    const foreign = new Error("no");
    foreign.stack = "Error: no\n    at x (https://elsewhere.test/a.js:1:2)";
    crash(failure("Failed to fetch"));
    crash(failure("error loading dynamically imported module: /assets/a.js"));
    crash(foreign);

    await expect(reports()).resolves.toHaveLength(0);
  });

  it("sends nothing after a no to the cookie question, until its own switch is on", async () => {
    const page = await openPage();
    page.answerConsent(false);
    crash(failure());

    await expect(reports()).resolves.toHaveLength(0);

    page.switchCrashReports(true);
    crash(failure());

    await expect(reports()).resolves.toHaveLength(1);
  });

  it("keeps its switch off through a yes to the cookie question", async () => {
    const page = await openPage();
    page.switchCrashReports(false);
    page.answerConsent(true);
    crash(failure());

    await expect(reports()).resolves.toHaveLength(0);
  });

  it("follows a no given in another tab", async () => {
    const page = await openPage();
    page.switchCrashReports(true);
    localStorage.setItem("rebots-crash-reports", "off");
    crash(failure());

    await expect(reports()).resolves.toHaveLength(0);
  });

  it("reports a call that keeps failing once", async () => {
    const page = await openPage();
    void page.captureCrash(failure(), { call: "inbox.list" });
    void page.captureCrash(failure(), { call: "inbox.list" });
    void page.captureCrash(failure(), { call: "inbox.counts" });

    await expect(reports()).resolves.toHaveLength(2);
  });

  it("stays as it was when usage statistics are switched off in the settings", async () => {
    const page = await openPage();
    page.switchUsage(true);
    page.switchUsage(false);

    expect(page.reportsCrashes()).toBeTruthy();
  });

  it("tells the desktop app whether to report its own", async () => {
    const told: boolean[] = [];
    vi.stubGlobal("rebotsDesktop", {
      setCrashReports: (isOn: boolean) => {
        told.push(isOn);
      },
    });
    const page = await openPage();
    page.switchCrashReports(false);

    expect(told).toStrictEqual([true, false]);
  });
});
