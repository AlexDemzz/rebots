import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const DAY = 24 * 60 * 60 * 1000;
const saved = vi.hoisted(() => new Map<string, string>());

vi.mock(import("expo-sqlite/kv-store"), () => ({
  default: {
    getItemSync: (key: string) => saved.get(key) ?? null,
    setItemSync: (key: string, value: string) => saved.set(key, value),
  } as never,
}));

/** The module as the next launch of the app finds it. */
const relaunch = () => {
  vi.resetModules();
  return import("./consent");
};

describe("consent", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-23") });
    saved.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("is a no until someone says yes", async () => {
    const { isAllowed } = await relaunch();

    expect(isAllowed("usage")).toBeFalsy();
    expect(isAllowed("errors")).toBeFalsy();
  });

  it("closing the questions refuses what was left, and keeps what was answered", async () => {
    const { answerConsent, refuseTheRest } = await relaunch();
    answerConsent("errors", true);
    refuseTheRest();
    const { isAllowed } = await relaunch();

    expect(isAllowed("errors")).toBeTruthy();
    expect(JSON.parse(saved.get("rebots-consent") ?? "")).toMatchObject({
      usage: { isAllowed: false },
    });
  });

  it("lasts six months", async () => {
    const { answerConsent, isAllowed } = await relaunch();
    answerConsent("usage", true);

    vi.advanceTimersByTime(179 * DAY);

    expect(isAllowed("usage")).toBeTruthy();

    vi.advanceTimersByTime(DAY);

    expect(isAllowed("usage")).toBeFalsy();
  });

  it("does not survive a change of the question", async () => {
    saved.set(
      "rebots-consent",
      JSON.stringify({ usage: { isAllowed: true, at: Date.now(), version: 0 } })
    );
    const { isAllowed } = await relaunch();

    expect(isAllowed("usage")).toBeFalsy();
  });

  it("is a no when what was saved can't be read", async () => {
    saved.set("rebots-consent", "{");
    const { isAllowed } = await relaunch();

    expect(isAllowed("usage")).toBeFalsy();
  });
});
