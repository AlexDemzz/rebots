import { describe, expect, it } from "vitest";

import { arrangeAnswers } from "./arrange";
import type { Room } from "./arrange";

const yes = { id: "yes", label: "Yes", style: "primary" as const };
const no = { id: "no", label: "No" };
const later = { id: "later", label: "Later" };
const long = { id: "long", label: "Ask me again next week" };
const longer = { id: "longer", label: "Rewrite it in a warmer tone" };
const drop = { id: "drop", label: "Drop it", style: "danger" as const };

const PHONE: Room = { width: 402, height: 874, fontScale: 1 };
const SMALL_PHONE: Room = { width: 375, height: 667, fontScale: 1 };
const LARGE_TEXT: Room = { ...PHONE, fontScale: 3 };

const ids = (...input: Parameters<typeof arrangeAnswers>) =>
  arrangeAnswers(...input).rows.map((row) => row.map(({ id }) => id));

describe(arrangeAnswers, () => {
  it("puts the suggested one of two on the side it is swiped to", () => {
    expect(ids([yes, no], PHONE)).toStrictEqual([["no", "yes"]]);
  });

  it.each([
    ["one is too long for half the width", long, PHONE],
    ["the text is large", later, LARGE_TEXT],
  ])("stacks two when %s", (_, other, room) => {
    expect(ids([other, yes], room)).toStrictEqual([["yes"], [other.id]]);
  });

  it("gives the suggested one of three a line of its own", () => {
    expect(ids([no, yes, later], PHONE)).toStrictEqual([
      ["yes"],
      ["no", "later"],
    ]);
  });

  it("keeps a dangerous one away from the end of the line", () => {
    expect(ids([yes, later, drop], PHONE)).toStrictEqual([
      ["yes"],
      ["drop", "later"],
    ]);
  });

  it("folds three long ones only where the card would lose its room", () => {
    const three = [yes, long, longer];

    expect(arrangeAnswers(three, PHONE).isFolded).toBeFalsy();
    expect(arrangeAnswers(three, SMALL_PHONE)).toStrictEqual({
      rows: [[yes]],
      isFolded: true,
    });
  });

  it("favors none of many when the bot suggests none", () => {
    expect(arrangeAnswers([no, later, long, drop], PHONE)).toStrictEqual({
      rows: [],
      isFolded: true,
    });
  });
});
