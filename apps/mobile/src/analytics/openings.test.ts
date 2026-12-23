import type { AppStateStatus } from "react-native";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { noteNotificationTap, watchOpenings } from "./openings";

const app = vi.hoisted(() => ({
  tell: (_state: AppStateStatus): void => undefined,
}));

vi.mock(import("react-native"), () => ({
  AppState: {
    addEventListener: (_event: string, tell: typeof app.tell) => {
      app.tell = tell;
    },
  } as never,
}));
vi.mock(import("./usage"), () => ({ count: () => {} }));

const SECOND = 1000;

const leaveFor = (time: number) => {
  app.tell("background");
  vi.advanceTimersByTime(time);
  app.tell("active");
};
const settle = () => vi.advanceTimersByTime(5 * SECOND);

/** Each test starts after the one before it, as the clock of a phone does. */
let today = Date.parse("2026-12-23");

describe(watchOpenings, () => {
  let openings: string[] = [];

  beforeEach(() => {
    today += 24 * 60 * 60 * SECOND;
    vi.useFakeTimers({ now: today });
    openings = [];
    watchOpenings((from) => openings.push(from));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts the launch, then a return after a while", () => {
    settle();
    leaveFor(10 * 60 * SECOND);
    settle();

    expect(openings).toStrictEqual(["other", "other"]);
  });

  it("takes a short absence for the same visit", () => {
    settle();
    leaveFor(10 * SECOND);
    app.tell("inactive");
    app.tell("active");
    settle();

    expect(openings).toStrictEqual(["other"]);
  });

  it("says when a notification opened the app, told before or after it is in front", () => {
    noteNotificationTap();
    settle();
    leaveFor(10 * SECOND);
    vi.advanceTimersByTime(SECOND);
    noteNotificationTap();
    settle();

    expect(openings).toStrictEqual(["notification", "notification"]);
  });

  it("forgets a tap on a banner of the open app", () => {
    settle();
    noteNotificationTap();
    settle();
    leaveFor(60 * SECOND);
    settle();

    expect(openings).toStrictEqual(["other", "other"]);
  });
});
