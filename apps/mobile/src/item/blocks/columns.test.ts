import { describe, expect, it } from "vitest";

import { layOutColumns } from "./columns";

const at = (available: number) => ({ available, fontSize: 14 });

describe(layOutColumns, () => {
  it("fills the width when the columns are narrower", () => {
    const { widths, isScrollable } = layOutColumns(
      ["Day", "Clicks"],
      [["Mon", 1200]],
      at(360)
    );

    expect(widths.reduce((sum, width) => sum + width, 0)).toBeCloseTo(360);
    expect(isScrollable).toBeFalsy();
  });

  it("scrolls when they are wider, and wraps a long text", () => {
    const { widths, isScrollable } = layOutColumns(
      ["Query", "Clicks", "Impressions", "Change since last month"],
      [["a very long query ".repeat(6), 1, 2, null]],
      at(360)
    );

    expect(isScrollable).toBeTruthy();
    expect(widths[0]).toBeLessThan(220);
  });
});
