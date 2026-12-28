import { describe, expect, it } from "vitest";

import { findBundledAsks, itemInputSchema } from "./item-input";

describe(findBundledAsks, () => {
  it("flags a title that asks two questions", () => {
    expect(
      findBundledAsks({ title: "Ship v2? And raise the price?" })?.path
    ).toBe("title");
  });

  it("flags a body that lists several questions", () => {
    const body =
      "Three things:\n1. Should we pause ads?\n2. Can I post the thread?\n3. Budget for January?";

    expect(
      findBundledAsks({ title: "A few questions", body })?.message
    ).toContain("3 questions");
  });

  it("sees listed questions in bold", () => {
    expect(
      findBundledAsks({
        title: "Before launch",
        body: "- **Pause the ads?**\n+ **Post the thread?**",
      })?.path
    ).toBe("body");
  });

  it("accepts questions that are quoted", () => {
    const body = '- Anna: "Where is my refund?"\n- Tom: "Is the site down?"';

    expect(findBundledAsks({ title: "Send both replies?", body })).toBeNull();
  });

  it("accepts a single ask with bullet-point context", () => {
    const body =
      "Context:\n- CTR dropped 30% this week\n- CPC is up to $1.20\nThe campaign is still under budget.";

    expect(
      findBundledAsks({ title: "Pause the X campaign?", body })
    ).toBeNull();
  });
});

describe("item input validation", () => {
  const base = { bot: "seo", dedupe_key: "k1", title: "Publish the post?" };

  it("rejects a default_action that is not one of the actions", () => {
    const result = itemInputSchema.safeParse({
      ...base,
      actions: [{ id: "yes", label: "Yes" }],
      default_action: "no",
    });

    expect(result.success).toBeFalsy();
  });

  it("rejects action ids the inbox reserves for itself", () => {
    const result = itemInputSchema.safeParse({
      ...base,
      actions: [{ id: "dismissed", label: "Skip" }],
    });

    expect(result.success).toBeFalsy();
  });

  it("rejects an item the owner cannot answer", () => {
    const result = itemInputSchema.safeParse({
      ...base,
      allow_text: false,
    });

    expect(result.success).toBeFalsy();
  });
});

const messagesOf = (input: unknown) => {
  const result = itemInputSchema.safeParse(input);
  return result.success
    ? []
    : result.error.issues.map((issue) => issue.message);
};

describe("item blocks", () => {
  const base = {
    bot: "seo",
    dedupe_key: "k1",
    title: "Set a weekly SEO goal?",
    body: "Search traffic has been flat for a month.",
  };
  const chart = {
    type: "chart",
    chart: "line",
    title: "Average position",
    unit: "position",
    x: ["W48", "W49", "W50", "W51"],
    series: [{ name: "Position", values: [3, 4, null, 1] }],
  };

  it("accepts a chart with a missing value", () => {
    expect(messagesOf({ ...base, blocks: [chart] })).toStrictEqual([]);
  });

  it("asks for one value per x label", () => {
    const short = { ...chart, series: [{ name: "Position", values: [3, 4] }] };

    expect(messagesOf({ ...base, blocks: [short] })).toStrictEqual([
      "Give one value per x label: 4 expected, 2 given. Use null for a missing value.",
    ]);
  });

  it("names the supported types when the type is unknown", () => {
    expect(
      messagesOf({ ...base, blocks: [{ type: "html", html: "<b>hi</b>" }] })
    ).toStrictEqual(["type must be one of: markdown, stats, chart, table"]);
  });

  it("rejects options outside the catalog instead of ignoring them", () => {
    expect(
      messagesOf({ ...base, blocks: [{ ...chart, curve: "monotone" }] })
    ).toHaveLength(1);
  });

  it("needs a body next to the blocks", () => {
    expect(
      messagesOf({ ...base, body: undefined, blocks: [chart] })
    ).toStrictEqual([
      "Items with blocks need a body: a sentence or two saying what the blocks show",
    ]);
  });

  it("counts questions listed across the body and markdown blocks", () => {
    const problem = findBundledAsks({
      ...base,
      body: "- Raise the budget?",
      blocks: [{ type: "markdown", text: "- Hire a writer?" }],
    });

    expect(problem?.path).toBe("blocks");
  });
});
