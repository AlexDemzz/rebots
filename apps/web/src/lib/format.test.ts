import { describe, expect, it } from "vitest";

import { initials, personName } from "./format";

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

describe(personName, () => {
  it.each([
    ["Sam Rivera", "sr@example.test", "Sam Rivera"],
    ["", "sam.rivera36@example.test", "Sam Rivera"],
    ["", "sam+bots@example.test", "Sam"],
    ["", "jean-paul_martin@example.test", "Jean Paul Martin"],
    ["", "007@example.test", "007"],
    ["", "_@example.test", "_@example.test"],
  ])("calls %j <%s> %s", (name, email, expected) => {
    expect(personName({ name, email })).toBe(expected);
  });
});
