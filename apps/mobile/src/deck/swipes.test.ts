import { describe, expect, it } from "vitest";

import { orderCards, swipeAnswer, swipeSnooze } from "./swipes";

const NOW = new Date(2026, 11, 23, 14);
const inHours = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000);

describe(swipeAnswer, () => {
  it("never picks an answer the bot did not suggest", () => {
    expect(
      swipeAnswer({
        actions: [
          { id: "delete", label: "Delete", style: "danger" },
          { id: "keep", label: "Keep" },
        ],
      })
    ).toBeNull();
  });

  it("picks the answer the bot suggests, wherever it stands", () => {
    expect(
      swipeAnswer({
        actions: [
          { id: "keep", label: "Keep" },
          { id: "send", label: "Send", style: "primary" },
        ],
      })?.action
    ).toBe("send");
  });
});

describe(swipeSnooze, () => {
  it("waits until tomorrow morning", () => {
    expect(
      swipeSnooze({ series: null, expiresAt: null }, NOW)?.until
    ).toStrictEqual(new Date(2026, 11, 24, 9));
  });

  it("comes back before a deadline that falls earlier", () => {
    const until = swipeSnooze(
      { series: null, expiresAt: inHours(3) },
      NOW
    )?.until;

    expect(until?.getTime()).toBeLessThan(inHours(3).getTime());
  });

  it("never puts off an update", () => {
    expect(
      swipeSnooze({ series: "daily-recap", expiresAt: null }, NOW)
    ).toBeNull();
  });

  it("refuses when the deadline is too close or already past", () => {
    expect(
      swipeSnooze({ series: null, expiresAt: inHours(0.05) }, NOW)
    ).toBeNull();
    expect(
      swipeSnooze({ series: null, expiresAt: inHours(-1) }, NOW)
    ).toBeNull();
  });
});

describe(orderCards, () => {
  const cards = [{ id: "urgent" }, { id: "in-hand" }, { id: "later" }];

  it("keeps the card in hand on top when a more urgent one arrives", () => {
    expect(orderCards(cards, "in-hand").map(({ id }) => id)).toStrictEqual([
      "in-hand",
      "urgent",
      "later",
    ]);
  });

  it("goes on with the list once that card has left", () => {
    expect(orderCards(cards, "answered")).toStrictEqual(cards);
  });
});
