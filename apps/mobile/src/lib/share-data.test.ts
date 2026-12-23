import { describe, expect, it } from "vitest";

import { shareData } from "./share-data";

const item = (id: string, seenAt: Date | null = null) => ({
  id,
  createdAt: new Date(1000),
  actions: [{ id: "yes" }],
  seenAt,
});

describe(shareData, () => {
  it("keeps the whole list when a fetch brings the same again", () => {
    const old = [item("a"), item("b")];

    expect(shareData(old, [item("a"), item("b")])).toBe(old);
  });

  it("renews only the row that changed", () => {
    const old = [item("a"), item("b")];
    const next = [item("a"), item("b", new Date(2000))];
    const shared = shareData(old, next) as typeof old;

    expect(shared).toStrictEqual(next);
    expect(shared[0]).toBe(old[0]);
    expect(shared[1]).not.toBe(old[1]);
    expect(shared[1]?.actions).toBe(old[1]?.actions);
  });

  it("takes a list that got shorter, longer or empty", () => {
    const old = [item("a"), item("b")];

    expect(shareData(old, [item("a")])).toStrictEqual([item("a")]);
    expect(shareData([item("a")], old)).toStrictEqual(old);
    expect(shareData(old, [])).toStrictEqual([]);
  });

  it("sees a key that went away or turned undefined", () => {
    expect(shareData({ a: 1, b: 2 }, { a: 1 })).toStrictEqual({ a: 1 });
    expect(shareData({ a: 1 }, { b: undefined })).toStrictEqual({
      b: undefined,
    });
  });
});
