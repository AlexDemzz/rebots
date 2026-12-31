import { describe, expect, it } from "vitest";

import { initials, openLabel, personName, relativeTime } from "./format";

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

const minutes = (count: number) => count * 60_000;

describe(relativeTime, () => {
  const now = Date.UTC(2026, 11, 23, 12);
  const words = new Intl.RelativeTimeFormat("en", {
    numeric: "auto",
    style: "short",
  });

  it.each([
    ["minute", 1, 1],
    ["minute", 1, 59],
    ["hour", 60, 1],
    ["hour", 60, 23],
    ["day", 1440, 1],
    ["day", 1440, 6],
    ["week", 10_080, 1],
    ["week", 10_080, 4],
    ["month", 43_200, 1],
    ["month", 43_200, 11],
    ["year", 525_600, 1],
    ["year", 525_600, 3],
  ] as const)(
    "says the same as Intl for units of a %s (%i min × %i)",
    (unit, size, count) => {
      for (const direction of [-1, 1]) {
        const date = new Date(now + minutes(size * count) * direction);

        expect(relativeTime(date, now)).toBe(
          words.format(count * direction, unit)
        );
      }
    }
  );
});

describe(openLabel, () => {
  it.each([
    ["https://www.npmjs.com/package/left-pad?tab=readme", "Open npmjs.com"],
    ["https://chat.example.com:8443/c/42", "Open chat.example.com:8443"],
    // What stands before the @ is a name to sign in with, not the site.
    ["https://bank.example@evil.example/login", "Open evil.example"],
  ])("names the site of %s", (url, label) => {
    expect(openLabel(url)).toBe(label);
  });

  it("keeps the end of a long host, which says whose site it is", () => {
    const label = openLabel(
      `https://accounts.bank.example.${"a".repeat(60)}.evil.example/`
    );

    expect(label).toMatch(/^Open ….*\.evil\.example$/u);
    expect(label.length).toBeLessThanOrEqual(29);
  });

  it.each(["mailto:someone@example.com", "tel:+15550100", "not a link", ""])(
    "names no site when there is none: %j",
    (url) => {
      expect(openLabel(url)).toBe("Open link");
    }
  );
});
