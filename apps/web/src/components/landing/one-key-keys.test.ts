// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";

import { shouldPlayOnKey } from "./one-key-keys";

/** The element a key press comes from: the one written out, inside a page, or the page. */
const within = (markup = "") => {
  document.body.innerHTML = `<main><div>${markup}</div></main>`;
  const target =
    document.querySelector("main > div > *") ??
    document.querySelector("main > div");
  if (!target) {
    throw new Error(`No element in ${markup}`);
  }
  return target;
};

const press = (
  overrides: { target?: Element; [key: string]: unknown } = {}
) => ({
  key: "1",
  repeat: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...overrides,
  target: overrides.target ?? within(),
});

const inView = { inView: true };

describe("the figure's key", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("plays on 1 pressed in the page", () => {
    expect(shouldPlayOnKey(press(), inView)).toBeTruthy();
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

  it.each([
    "<textarea></textarea>",
    "<input>",
    "<select></select>",
    '<div contenteditable="true"></div>',
    '<div role="textbox"></div>',
    "<dialog></dialog>",
    '<div role="dialog"></div>',
    '<div role="alertdialog"></div>',
    '<div role="menu"></div>',
    "<section data-keys-scope></section>",
  ])("leaves a 1 typed inside %s to it", (place) => {
    expect(
      shouldPlayOnKey(press({ target: within(place) }), inView)
    ).toBeFalsy();
  });

  it("plays inside an element that is no longer editable", () => {
    expect(
      shouldPlayOnKey(
        press({ target: within('<div contenteditable="false"></div>') }),
        inView
      )
    ).toBeTruthy();
  });
});
