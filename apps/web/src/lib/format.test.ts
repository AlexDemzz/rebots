import { describe, expect, it } from "vitest";

import { initials } from "./format";

describe(initials, () => {
  it.each([
    ["Home lab", "HL"],
    ["OpenBot", "OB"],
    ["Claude", "Cl"],
    ["cursor", "Cu"],
    ["grok/sales", "GS"],
    ["CI", "CI"],
    ["X", "X"],
    ["Été 2026", "É2"],
    ["🤖 Home", "Ho"],
    ["🤖", "?"],
  ])("shortens %s to %s", (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
