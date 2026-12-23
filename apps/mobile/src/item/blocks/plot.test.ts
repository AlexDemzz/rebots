import type { ChartBlock } from "@rebots/db/inbox-types";
import { describe, expect, it } from "vitest";

import {
  describeChart,
  layOutChart,
  linePath,
  niceTicks,
  pickLabels,
} from "./plot";

const SIZE = { width: 340, height: 220, fontSize: 12 };

const chart = (block: Partial<ChartBlock>): ChartBlock => ({
  type: "chart",
  chart: "line",
  title: "Position",
  unit: "rank",
  x: ["Nov 1", "Nov 8", "Nov 15"],
  series: [{ name: "Us", values: [9, null, 2] }],
  ...block,
});

const heights = (block: ChartBlock) =>
  layOutChart(block, SIZE).points[0]?.map((point) => point?.y ?? 0) ?? [];

describe(niceTicks, () => {
  it.each([
    [0, 55, [0, 20, 40, 60]],
    [1.8, 9, [0, 2, 4, 6, 8, 10]],
    [0.1, 0.3, [0.1, 0.15, 0.2, 0.25, 0.3]],
    [-12, 30, [-20, 0, 20, 40]],
    [5, 5, [4.5, 4.75, 5, 5.25, 5.5]],
    [0, 0, [-1, -0.5, 0, 0.5, 1]],
  ])("covers %d to %d with round values", (min, max, ticks) => {
    expect(niceTicks(min, max)).toStrictEqual(ticks);
  });
});

describe(pickLabels, () => {
  it("keeps the first and the last when they don't all fit", () => {
    expect(pickLabels(60, 4)).toStrictEqual([0, 20, 39, 59]);
  });

  it("shows each label once when there is room", () => {
    expect(pickLabels(3, 10)).toStrictEqual([0, 1, 2]);
  });
});

describe(linePath, () => {
  it("breaks at a missing reading and reports the ones left alone", () => {
    const { path, alone } = linePath([
      { x: 0, y: 1 },
      { x: 1, y: 2 },
      null,
      { x: 3, y: 4 },
    ]);

    expect(path).toBe("M0.0 1.0L1.0 2.0M3.0 4.0");
    expect(alone).toStrictEqual([{ x: 3, y: 4 }]);
  });
});

describe(layOutChart, () => {
  it("puts the lowest value of a line on top when lower is better", () => {
    const [nine = 0, , two = 0] = heights(chart({ better: "lower" }));

    expect(two).toBeLessThan(nine);
  });

  it("grows bars from zero, whichever way is better", () => {
    const { bars, ticks } = layOutChart(
      chart({
        chart: "bar",
        better: "lower",
        series: [{ name: "Us", values: [40, -10, 50] }],
      }),
      SIZE
    );
    const zero = ticks.find(({ text }) => text === "0")?.y ?? 0;
    const [up, down] = bars;

    expect((up?.y ?? 0) + (up?.height ?? 0)).toBeCloseTo(zero);
    expect(down?.y).toBeCloseTo(zero);
  });

  it("makes room for a target outside of the values", () => {
    const { targetY, top, bottom } = layOutChart(
      chart({ target: { value: 40 } }),
      SIZE
    );

    expect(targetY).toBeGreaterThanOrEqual(top);
    expect(targetY).toBeLessThanOrEqual(bottom);
  });

  it("keeps labels apart and inside the chart", () => {
    const { labels } = layOutChart(
      chart({
        x: Array.from({ length: 60 }, (_, index) => `December ${index}`),
        series: [{ name: "Us", values: Array.from({ length: 60 }, () => 1) }],
      }),
      SIZE
    );
    for (const [index, label] of labels.entries()) {
      const next = labels[index + 1];

      expect(label.left + label.width).toBeLessThanOrEqual(
        next ? next.left : SIZE.width
      );
    }
  });
});

describe(describeChart, () => {
  it("tells where a line starts and ends, and its target", () => {
    expect(
      describeChart(
        chart({ better: "lower", target: { value: 3, label: "Top 3" } })
      )
    ).toBe(
      "Line chart, Position, in rank. Us: 9 on Nov 1, 2 on Nov 15, between 2 and 9. Top 3: 3. Lower is better."
    );
  });
});
