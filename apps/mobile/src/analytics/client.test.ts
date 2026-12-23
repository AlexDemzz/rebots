import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createClient } from "./client";
import type { Client } from "./client";
import { answerConsent } from "./consent";
import { PURPOSES } from "./purposes";
import type { Purpose } from "./purposes";

vi.mock(import("expo-sqlite/kv-store"), () => ({
  default: { getItemSync: () => null, setItemSync: () => null } as never,
}));
vi.mock(import("react-native/Libraries/Core/ExceptionsManager"), () => ({
  default: { handleException: () => null },
}));

/** Put wherever someone's words could be. It must never be in what is sent. */
const MARKER = "Zanzibar";

interface Sent {
  event: string;
  distinct_id: string;
  properties: Record<string, unknown>;
}

/** Stands in for the network, so nothing leaves this computer. */
const requests: { url: string; headers: unknown; body: string }[] = [];

const events = () =>
  requests.flatMap(({ body }): Sent[] => JSON.parse(body).batch);

const answer = (url: string, { headers, body }: RequestInit) => {
  requests.push({ url, headers, body: String(body) });
  return Promise.resolve(Response.json({ status: 1, results: {} }));
};

const allow = (...allowed: Purpose[]) => {
  for (const purpose of PURPOSES) {
    answerConsent(purpose, allowed.includes(purpose));
  }
};

/** Someone's words in every part of an error, with a message that imitates a line of a stack. */
const failure = () => {
  const error = new Error(
    `"${MARKER}" to ${MARKER}@example.com failed\n    at ${MARKER} (app.bundle:1:2)`,
    { cause: new TypeError(`${MARKER} is not a function`) }
  );
  error.name = MARKER;
  return Object.assign(error, { bot: MARKER, body: { text: MARKER } });
};

describe(createClient, () => {
  let client: Client;

  const captureBoth = async () => {
    client.capture("app_opened", { from: "notification", layout: "cards" });
    client.captureException(failure());
    await client.flush();
  };

  beforeEach(() => {
    requests.length = 0;
    vi.stubGlobal("fetch", answer);
    client = createClient({ key: "phc_test", host: "https://posthog.test" });
  });

  afterEach(() => {
    client.close();
    vi.unstubAllGlobals();
  });

  it("sends none of the words around an event or an error", async () => {
    allow("usage", "errors");
    client.register({ bot: MARKER });
    client.addExceptionStep(`Opened ${MARKER}`);
    client.capture("answer_sent", { method: "written", text: MARKER });
    client.capture("answer_sent", { method: MARKER });
    client.capture(MARKER, { method: "swipe" });
    client.captureException(failure());
    client.captureException(MARKER);
    client.captureException({ [MARKER]: MARKER });
    await client.flush();

    expect(events().map(({ event }) => event)).toStrictEqual([
      "answer_sent",
      "answer_sent",
      "$exception",
      "$exception",
      "$exception",
    ]);
    expect(JSON.stringify(requests)).not.toContain(MARKER);
  });

  it("sends an event with its listed details and nothing about the phone or its owner", async () => {
    allow("usage");
    client.capture("answer_sent", { method: "swipe", itemId: "item_1" });
    await client.flush();

    expect(events()[0]?.properties).toStrictEqual({
      method: "swipe",
      $os_name: "iOS",
      $geoip_disable: true,
    });
  });

  it("sends of an error its kind and where it happened", async () => {
    allow("errors");
    client.captureException(new TypeError(MARKER));
    await client.flush();

    expect(events()[0]?.properties.$exception_list).toMatchObject([
      {
        type: "TypeError",
        value: "TypeError",
        stacktrace: { frames: expect.arrayContaining([expect.anything()]) },
      },
    ]);
  });

  it("takes each yes for its own purpose only", async () => {
    allow("usage");
    await captureBoth();
    allow("errors");
    await captureBoth();
    allow();
    await captureBoth();

    expect(events().map(({ event }) => event)).toStrictEqual([
      "app_opened",
      "$exception",
    ]);
  });

  it("asks PostHog for nothing by itself", async () => {
    allow("usage", "errors");
    await client.ready();
    await client.flush();

    expect(requests).toHaveLength(0);
  });

  it("drops what was waiting once it is closed", async () => {
    allow("usage", "errors");
    client.capture("snoozed");
    client.close();
    await client.flush();

    expect(requests).toHaveLength(0);
  });
});
