import { describe, expect, it } from "vitest";

import { cutLine, listInput, nextRows } from "./paging";

const none = { needs: 0, updates: 0, snoozed: 0, waiting: 0, done: 0 };

const counts = {
  ...none,
  needs: 90,
  updates: 45,
  done: 5000,
  bySource: { src_1: { ...none, needs: 101 } },
};

describe("what Show more adds", () => {
  it("counts the updates of the inbox, which its badge leaves out", () => {
    expect(nextRows(counts, listInput({ view: "needs" }))).toBe(35);
  });

  it("counts one source when only that one is shown", () => {
    const input = listInput({ view: "needs", sourceId: "src_1" });

    expect(nextRows(counts, input)).toBe(1);
  });

  it("adds a page at a time, and stops at the most the server gives", () => {
    expect(nextRows(counts, listInput({ view: "done" }))).toBe(100);

    const whole = listInput({ view: "done", limit: 1000 });

    expect(nextRows(counts, whole)).toBe(0);
    expect(cutLine(counts, whole)).toBe("Only the first 1,000 are shown.");
  });

  it("adds nothing to a list that is whole, or before its counts are there", () => {
    expect(nextRows(counts, listInput({ view: "snoozed" }))).toBe(0);
    expect(nextRows(undefined, listInput({ view: "done" }))).toBe(0);
  });
});
