import { describe, expect, it } from "vitest";

import { shouldPlayOnKey } from "./one-key-keys";

/** An element inside the ancestors named, each by one simple selector. */
const within = (...ancestors: string[]) => ({
  closest: (selectors: string) =>
    selectors.split(", ").some((selector) => ancestors.includes(selector))
      ? {}
      : null,
});

const press = (overrides = {}) => ({
  key: "1",
  repeat: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  target: within("main"),
  ...overrides,
});

const inView = { inView: true };

describe("the figure's key", () => {
  it("plays on 1, with or without Shift", () => {
    expect(shouldPlayOnKey(press(), inView)).toBeTruthy();
    expect(shouldPlayOnKey(press({ shiftKey: true }), inView)).toBeTruthy();
  });

  it("stays quiet while the figure is out of view", () => {
    expect(shouldPlayOnKey(press(), { inView: false })).toBeFalsy();
  });

  it("leaves other keys, held keys and shortcuts alone", () => {
    expect(shouldPlayOnKey(press({ key: "2" }), inView)).toBeFalsy();
    expect(shouldPlayOnKey(press({ repeat: true }), inView)).toBeFalsy();
    expect(shouldPlayOnKey(press({ metaKey: true }), inView)).toBeFalsy();
    expect(shouldPlayOnKey(press({ ctrlKey: true }), inView)).toBeFalsy();
    expect(shouldPlayOnKey(press({ altKey: true }), inView)).toBeFalsy();
  });

  it("leaves a 1 typed in a field, a dialog or the sample inbox to them", () => {
    for (const place of [
      "textarea",
      "input",
      "[role='dialog']",
      "[data-keys-scope]",
    ]) {
      expect(
        shouldPlayOnKey(press({ target: within(place) }), inView)
      ).toBeFalsy();
    }
  });

  it("plays when the key has no element to come from", () => {
    expect(shouldPlayOnKey(press({ target: null }), inView)).toBeTruthy();
  });
});
