import { describe, expect, it, vi } from "vitest";

import { isSwipe } from "./use-link-press";

vi.mock(import("./open-url"), () => ({ openUrl: async () => {} }));

describe(isSwipe, () => {
  it.each([
    ["a tap", 200, 200, false],
    ["a finger that shakes", 200, 206, false],
    ["a swipe to the right", 200, 260, true],
    ["a swipe to the left", 200, 140, true],
    ["a screen reader's press", 200, undefined, false],
  ])("tells %s", (_, from, to, expected) => {
    expect(isSwipe(from, to)).toBe(expected);
  });
});
