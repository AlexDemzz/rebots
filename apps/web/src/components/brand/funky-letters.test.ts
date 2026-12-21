import { describe, expect, it } from "vitest";

import { funkyLayout } from "./funky-letters";

const lettersOf = (text: string) => funkyLayout([text]).lines[0].letters;

describe(funkyLayout, () => {
  it("measures the headline by its widest line at that line's scale", () => {
    const small = funkyLayout(["MMMM", "MM"]).width;
    const { width } = funkyLayout(["MMMM", { text: "MM", scale: 3 }]);

    // Two letters at three times the size outrun four at the base size.
    expect(width).toBeGreaterThan(small);
    expect(width / small).toBeCloseTo(1.5, 1);
  });

  it("starts a line in by the lean of its first letter's ink, so every line's ink hangs from one edge", () => {
    const [square] = funkyLayout(["MM"]).lines;
    const [peaked] = funkyLayout(["AM"]).lines;

    // Both first letters lean the same way: the M swings its top-left corner out, while the
    // A, inked only at its foot on that side, moves its ink in.
    expect(peaked.letters[0].rotate).toBe(square.letters[0].rotate);
    expect(square.inset).toBeGreaterThan(0);
    expect(peaked.inset).toBe(-square.inset);
  });

  it("leaves room past the last letter for its lean", () => {
    // A lone letter leans out as far on its right as on its left.
    const alone = funkyLayout(["M"]);
    const advance = alone.width - 2 * alone.lines[0].inset;
    const { lines, width } = funkyLayout(["MM"]);

    expect(width).toBeGreaterThan(lines[0].inset + 2 * advance);
  });

  it("keeps punctuation upright on the baseline of the letter before it", () => {
    const [letter, stop] = lettersOf("AB.").slice(1);

    expect(stop.rotate).toBe(0);
    expect(stop.shift).toBe(letter.shift);
  });

  it("does not let a space take a turn in the dance", () => {
    const together = lettersOf("AB");
    const apart = lettersOf("A B").filter((letter) => letter.char !== " ");

    expect(apart.map(({ rotate, shift }) => [rotate, shift])).toStrictEqual(
      together.map(({ rotate, shift }) => [rotate, shift])
    );
  });

  it("starts each line at another step of the dance, so stacked lines do not lean alike", () => {
    const [first, second] = funkyLayout(["ABC", "ABC"]).lines;

    expect(second.letters.map((letter) => letter.rotate)).not.toStrictEqual(
      first.letters.map((letter) => letter.rotate)
    );
  });
});
