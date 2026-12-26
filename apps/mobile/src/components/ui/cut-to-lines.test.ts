import { describe, expect, it } from "vitest";

import { cutToLines } from "./cut-to-lines";

const FULL = "aaaa bbbb cccc dddd ";

describe(cutToLines, () => {
  it("ends on a whole word, with room for what opens the rest", () => {
    expect(cutToLines([FULL, FULL, FULL, FULL, "end"])).toBe(
      `${FULL}${FULL}${FULL}aaaa bbbb`
    );
  });

  it("keeps a last line that is short enough already", () => {
    expect(cutToLines([FULL, FULL, FULL, "aaaa\n", "end"])).toBe(
      `${FULL}${FULL}${FULL}aaaa`
    );
  });

  it("cuts nothing that fits", () => {
    expect(cutToLines([FULL, FULL, FULL, FULL])).toBeNull();
  });
});
