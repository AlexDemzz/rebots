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
      kind: "decision",
      allow_text: false,
    });

    expect(result.success).toBeFalsy();
  });
});
