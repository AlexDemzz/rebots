// @vitest-environment jsdom
import { gunzipSync } from "node:zlib";

import { act, renderHook } from "@testing-library/react";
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
const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date("2027-01-04T10:00:00Z");

interface Sent {
  event: string;
  properties: Record<string, unknown>;
}

/** Stands in for the network, so nothing leaves this computer. PostHog keeps the one it finds first. */
const requests: { url: string; body: unknown }[] = [];
let isOnline = true;
const network = (url: string, { body }: RequestInit = {}) => {
  requests.push({ url, body });
  return isOnline
    ? Promise.resolve(Response.json({ status: 1 }))
    : Promise.reject(new TypeError("Failed to fetch"));
};

const readBody = async (body: unknown) => {
  const buffer = await new Response(body as BodyInit).arrayBuffer();
  const bytes = Buffer.from(buffer);
  return (bytes[0] === 0x1f ? gunzipSync(bytes) : bytes).toString();
};

const sent = async (): Promise<Sent[]> => {
  const bodies = await Promise.all(requests.map(({ body }) => readBody(body)));
  return bodies.flatMap((body) => JSON.parse(body).batch);
};

const settle = () => vi.advanceTimersByTimeAsync(5000);

/** Gives the page the time to load PostHog. */
const load = async () => {
  await settle();
  await vi.dynamicImportSettled();
  await settle();
};

type Analytics = typeof import("./posthog");
let openedPage: Analytics;

/** A page as it loads: every module anew, with what the browser kept. */
const openPage = async (path = "/"): Promise<Analytics> => {
  vi.resetModules();
  window.history.replaceState(null, "", path);
  const analytics = await import("./posthog");
  analytics.startAnalytics(KEY);
  openedPage = analytics;
  await load();
  return analytics;
};

const go = async (path: string) => {
  window.history.pushState(null, "", path);
  openedPage.countPage();
  await settle();
};

/** Fast enough for what PostHog calls a rage click. */
const clickAngrily = async () => {
  for (let clicks = 0; clicks < 5; clicks += 1) {
    document.querySelector("button")?.click();
  }
  await settle();
};

const answer = async ({ answerConsent }: Analytics, isAllowed: boolean) => {
  answerConsent(isAllowed);
  await load();
};

const inDesktopApp = () => vi.stubGlobal("rebotsDesktop", { version: "0.4.0" });

const storedByPostHog = () =>
  [
    ...Object.keys(localStorage),
    ...Object.keys(sessionStorage),
    ...document.cookie.split("; "),
  ].filter((name) => name.includes(KEY));

/** What a yes to the first version of the question left: PostHog's own cookie, and its identifier. */
const answeredBefore = (choice: 0 | 1) => {
  const cookies = [
    `__ph_opt_in_out_${KEY}=${choice}`,
    ...(choice === 0
      ? [`__ph_opt_in_out_${KEY}_out_at=${NOW.getTime() - 100 * DAY}`]
      : []),
  ];
  vi.spyOn(document, "cookie", "get").mockReturnValue(cookies.join("; "));
  localStorage.setItem(`ph_${KEY}_posthog`, '{"distinct_id":"old"}');
};

describe("what leaves the page", () => {
  beforeAll(async () => {
    // Read once, it then loads as fast as the pages of the tests expect.
    await import("posthog-js");
  });

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    requests.length = 0;
    localStorage.clear();
    sessionStorage.clear();
    document.body.innerHTML = `<main class="${MARKER}"><button type="button" title="${MARKER}">${MARKER}</button></main>`;
    document.title = MARKER;
    isOnline = true;
    vi.stubGlobal("fetch", network);
  });

  afterEach(async () => {
    // Stops the client of this page, whose listeners outlive it.
    localStorage.clear();
    inDesktopApp();
    window.dispatchEvent(new Event("storage"));
    await settle();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe("in a browser", () => {
    it("counts pages before an answer, with nothing more than the count needs", async () => {
      await openPage("/connect?utm_source=x&gclid=1#top");
      await clickAngrily();
      await go("/login");

      const events = await sent();

      expect(events.map(({ event }) => event)).toStrictEqual([
        "$pageview",
        "$pageview",
      ]);
      expect(events[0]?.properties).toStrictEqual({
        token: KEY,
        distinct_id: "$posthog_cookieless",
        $cookieless_mode: true,
        $process_person_profile: false,
        $host: "localhost:3000",
        $raw_user_agent: navigator.userAgent,
        $timezone: expect.any(String),
        $referring_domain: "$direct",
        $referrer: "$direct",
        $current_url: "http://localhost:3000/connect",
        $pathname: "/connect",
        $geoip_disable: true,
        app: "web",
      });
      expect(Object.keys(events[1]?.properties ?? {})).toStrictEqual(
        Object.keys(events[0]?.properties ?? {})
      );
      expect(storedByPostHog()).toHaveLength(0);
    });

    it("counts pages after a yes, with the campaign and no ad id, and never a click", async () => {
      const page = await openPage("/connect?utm_source=x&gclid=1&fbclid=2");
      await answer(page, true);
      requests.length = 0;
      await clickAngrily();
      await go("/inbox");
      await clickAngrily();
      window.dispatchEvent(new Event("pagehide"));
      await settle();

      const events = await sent();

      expect(events.map(({ event }) => event)).toStrictEqual([
        "$pageview",
        "$pageleave",
      ]);
      expect(events[0]?.properties).toMatchObject({
        $prev_pageview_pathname: "/connect",
        $prev_pageview_duration: expect.any(Number),
        $session_entry_utm_source: "x",
      });
      expect(JSON.stringify(events)).not.toMatch(/gclid|fbclid/u);
    });

    it("sends the page where the yes was given, under its new identifier", async () => {
      const page = await openPage("/?utm_source=x");
      requests.length = 0;
      await answer(page, true);

      await expect(sent()).resolves.toMatchObject([
        { event: "$pageview", properties: { utm_source: "x" } },
      ]);
    });

    it("sends nothing after a no, not even a page", async () => {
      const page = await openPage();
      await answer(page, false);
      requests.length = 0;
      await clickAngrily();
      await go("/connect");
      await openPage("/download");

      expect(requests).toHaveLength(0);
    });

    it("takes a yes to the old question for no answer, and erases its identifier", async () => {
      answeredBefore(1);
      await openPage();
      await clickAngrily();

      await expect(sent()).resolves.toMatchObject([
        { event: "$pageview", properties: { $cookieless_mode: true } },
      ]);
      expect(localStorage.getItem(`ph_${KEY}_posthog`)).toBeNull();
    });

    it("keeps a no to the old question for the days it had left", async () => {
      answeredBefore(0);
      await openPage();

      expect(requests).toHaveLength(0);

      vi.restoreAllMocks();
      vi.setSystemTime(NOW.getTime() + 81 * DAY);
      await openPage();

      await expect(sent()).resolves.toMatchObject([{ event: "$pageview" }]);
    });
  });

  describe("in the desktop app", () => {
    beforeEach(() => {
      inDesktopApp();
    });

    it("sends nothing before an answer", async () => {
      await openPage("/inbox");
      await go("/settings");

      expect(requests).toHaveLength(0);
      expect(storedByPostHog()).toHaveLength(0);
    });

    it("says after a yes that it is the app, and which version", async () => {
      const page = await openPage("/inbox");
      await answer(page, true);

      await expect(sent()).resolves.toMatchObject([
        {
          event: "$pageview",
          properties: { app: "desktop", app_version: "0.4.0" },
        },
      ]);
    });

    it("sends nothing after a no", async () => {
      const page = await openPage("/inbox");
      await answer(page, false);
      await openPage("/settings");

      expect(requests).toHaveLength(0);
    });

    it("takes a yes to the old question for no answer, and erases its identifier", async () => {
      answeredBefore(1);
      await openPage("/inbox");

      expect(requests).toHaveLength(0);
      expect(localStorage.getItem(`ph_${KEY}_posthog`)).toBeNull();
    });
  });

  it("stops at once when the yes is taken back, and erases the identifier", async () => {
    const page = await openPage();
    await answer(page, true);

    expect(storedByPostHog()).not.toHaveLength(0);

    await answer(page, false);
    requests.length = 0;
    await clickAngrily();
    await go("/connect");
    window.dispatchEvent(new Event("pagehide"));
    await vi.advanceTimersByTimeAsync(DAY);

    expect(requests).toHaveLength(0);
    expect(storedByPostHog()).toHaveLength(0);
  });

  it("drops what waited for the network when the yes is taken back", async () => {
    const page = await openPage();
    isOnline = false;
    await answer(page, true);
    await answer(page, false);
    requests.length = 0;
    await vi.advanceTimersByTimeAsync(DAY);

    expect(requests).toHaveLength(0);
  });

  it("follows a no given in another tab", async () => {
    const page = await openPage();
    await answer(page, true);
    const saved = JSON.parse(localStorage.getItem("rebots-consent") ?? "");
    localStorage.setItem(
      "rebots-consent",
      JSON.stringify({ ...saved, isAllowed: false })
    );
    requests.length = 0;
    await go("/connect");

    expect(requests).toHaveLength(0);
    expect(storedByPostHog()).toHaveLength(0);
  });

  it("lets a yes last 180 days, whatever the visits in between", async () => {
    const page = await openPage();
    await answer(page, true);
    vi.setSystemTime(NOW.getTime() + 179 * DAY);
    requests.length = 0;
    await openPage();

    await expect(sent()).resolves.toMatchObject([
      { properties: { $session_id: expect.any(String) } },
    ]);

    vi.setSystemTime(NOW.getTime() + 180 * DAY + 60_000);
    requests.length = 0;
    await go("/connect");

    await expect(sent()).resolves.toMatchObject([
      { event: "$pageview", properties: { $cookieless_mode: true } },
    ]);
    expect(storedByPostHog()).toHaveLength(0);
  });

  it("sends a listed event with its listed values, and only after a yes", async () => {
    const page = await openPage();
    const countAnything: (name: string, details: object) => unknown =
      page.count as never;
    await page.count("signed_up", {});
    await answer(page, true);
    requests.length = 0;
    await page.count("download_started", { system: "ios" });
    await countAnything("answer_sent", { method: MARKER, text: MARKER });
    await countAnything(MARKER, { method: "button" });
    await answer(page, false);
    await page.count("agent_connected", {});

    const events = await sent();

    expect(events.map(({ event }) => event)).toStrictEqual([
      "download_started",
      "answer_sent",
    ]);
    expect(events[0]?.properties).toMatchObject({ system: "ios", app: "web" });
    expect(events[1]?.properties).not.toHaveProperty("method");
    expect(JSON.stringify(events)).not.toContain(MARKER);
  });

  it("counts a sign-up once, from the yes on", async () => {
    const page = await openPage("/inbox");
    const { useCountSignUp } = await import("./sign-up");
    const { rerender, unmount } = renderHook(useCountSignUp, {
      initialProps: null as number | null,
    });
    rerender(NOW.getTime());

    expect(localStorage).toHaveLength(0);

    await act(() => answer(page, true));
    unmount();
    renderHook(() => useCountSignUp(NOW.getTime()));
    await settle();

    const events = await sent();

    expect(events.map(({ event }) => event)).toStrictEqual([
      "$pageview",
      "$pageview",
      "signed_up",
    ]);
  });

  it("never sends the words or the ids of a page", async () => {
    vi.spyOn(document, "referrer", "get").mockReturnValue(
      `https://example.com/${MARKER}?q=${MARKER}`
    );
    const page = await openPage(`/sources/${MARKER}?item=${MARKER}#${MARKER}`);
    await answer(page, true);
    await go(`/inbox?view=needs&source=${MARKER}&item=${MARKER}`);
    await go(`/${MARKER}`);
    await go(`/download/${MARKER}`);
    await go(`/connect?utm_source=${MARKER}@example.com&other=${MARKER}`);
    window.dispatchEvent(new Event("pagehide"));
    await settle();

    const events = await sent();

    expect(JSON.stringify([requests, events])).not.toContain(MARKER);
    expect(events.map(({ properties }) => properties.$pathname)).toStrictEqual([
      "/sources/:id",
      "/sources/:id",
      "/inbox",
      "/:unknown",
      "/:unknown",
      "/connect",
      "/connect",
    ]);
    expect(events[2]?.properties).toMatchObject({
      $prev_pageview_pathname: "/sources/:id",
      $session_entry_pathname: "/sources/:id",
      $session_entry_url: "http://localhost:3000/sources/:id",
      $referrer: "https://example.com",
    });
  });
});
