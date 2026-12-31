import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { Client } from "./client";
import { countConnections } from "./connections";
import { answerConsent } from "./consent";
import { startAnalytics } from "./posthog";
import { count } from "./usage";

const started = vi.hoisted((): { client?: Client } => ({}));

vi.mock(import("expo-sqlite/kv-store"), () => ({
  default: { getItemSync: () => null, setItemSync: () => null } as never,
}));
vi.mock(import("react-native/Libraries/Core/ExceptionsManager"), () => ({
  default: { handleException: () => null },
}));
vi.mock(import("@/lib/env"), () => ({
  POSTHOG: { key: "phc_test", host: "https://posthog.test" },
}));
vi.mock(import("@/lib/splash"), () => ({
  firstScreen: Promise.resolve(null),
}));
vi.mock(import("./client"), async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    createClient: (options) => {
      started.client = original.createClient(options);
      return started.client;
    },
  };
});

/** In all that names a bot or its source. It must never be in what is sent. */
const MARKER = "Zanzibar";

/** Stands in for the network, so nothing leaves this computer. */
const requests: string[] = [];
vi.stubGlobal("fetch", (_url: string, { body }: RequestInit) => {
  requests.push(String(body));
  return Promise.resolve(Response.json({ status: 1 }));
});

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 12, minute));

let test = 0;

/** A source as the server lists it, let in at a minute of the test. */
const source = (allowed: number | null, name = "scout") => ({
  id: `${MARKER}-${name}-${test}`,
  name: MARKER,
  allowedAt: allowed === null ? null : at(allowed),
  lastFiledAt: null as Date | null,
  setUpAt: null as Date | null,
  replyUrl: null as string | null,
});

const events = () =>
  requests.flatMap(
    (body): { event: string; properties: Record<string, unknown> }[] =>
      JSON.parse(body).batch
  );

/** All that left. A last event, sent after a yes, tells that nothing is still on its way. */
const sent = async () => {
  answerConsent("usage", true);
  count("snoozed", {});
  await vi.waitFor(async () => {
    await started.client?.flush();

    expect(events().at(-1)?.event).toBe("snoozed");
  });
  return events().slice(0, -1);
};

describe(countConnections, () => {
  beforeAll(startAnalytics);

  beforeEach(() => {
    test += 1;

    requests.length = 0;
    answerConsent("usage", true);
  });

  it("sends the event with nothing about the bot", async () => {
    countConnections([], [source(5)]);
    const [event, ...others] = await sent();

    expect(others).toHaveLength(0);
    expect(event?.event).toBe("agent_connected");
    expect(event?.properties).toStrictEqual({
      $os_name: "iOS",
      $geoip_disable: true,
    });
    expect(requests.join("")).not.toContain(MARKER);
  });

  it("sends it once over the refetches, the later steps and a return to the screen", async () => {
    const before = [source(null)];
    const allowed = source(5);
    const setUp = { ...allowed, setUpAt: at(6) };
    const withWebhook = { ...setUp, replyUrl: "https://hooks.example.test" };
    const asked = { ...withWebhook, lastFiledAt: at(8) };
    for (const now of [
      before[0],
      allowed,
      allowed,
      setUp,
      withWebhook,
      asked,
    ]) {
      countConnections(before, now ? [now] : []);
    }
    countConnections([asked], [asked]);

    await expect(sent()).resolves.toHaveLength(1);
  });

  it("sends it once when two screens follow the same bot", async () => {
    countConnections([], [source(5)]);
    countConnections([source(null)], [source(5)]);

    await expect(sent()).resolves.toHaveLength(1);
  });

  it("sends nothing for a bot let in before the screen opened, whatever it does next", async () => {
    const before = source(5);
    const later = { ...before, setUpAt: at(6), lastFiledAt: at(7) };
    countConnections([before], [before]);
    countConnections([before], [later]);

    await expect(sent()).resolves.toHaveLength(0);
  });

  it("counts a source that lets a bot in again, and each source on its own", async () => {
    const before = [source(5), source(5, "other")];
    countConnections(before, [source(6), source(5, "other")]);
    countConnections(before, [source(7), source(8, "other")]);

    await expect(sent()).resolves.toHaveLength(3);
  });

  it("sends nothing when a bot is taken off, which leaves the time of an earlier one", async () => {
    const before = [source(5)];
    countConnections(before, [source(3)]);
    countConnections(before, [source(null)]);
    countConnections(before, []);

    await expect(sent()).resolves.toHaveLength(0);
  });

  it("keeps nothing of a connection made without a yes, even for a later yes", async () => {
    answerConsent("usage", false);
    countConnections([], [source(5)]);
    answerConsent("usage", true);
    countConnections([], [source(5)]);

    await expect(sent()).resolves.toHaveLength(0);
  });
});

describe("before any answer", () => {
  it("sends nothing and does not start PostHog", async () => {
    vi.resetModules();
    started.client = undefined;
    requests.length = 0;
    const [{ countConnections: countFresh }, { startAnalytics: startFresh }] =
      await Promise.all([import("./connections"), import("./posthog")]);
    startFresh();
    countFresh([], [source(5)]);
    await vi.dynamicImportSettled();

    expect(started.client).toBeUndefined();
    expect(requests).toHaveLength(0);
  });
});
