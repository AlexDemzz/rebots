// The "dancing letters" rule of the marketing headlines. It has no imports and only erasable
// types, so scripts/brand-assets.mjs loads it as is to draw the Open Graph image.

export interface FunkyLineOptions {
  text: string;
  /**
   * Size of this line, relative to the headline's font size. Every line hangs from the
   * left edge and ends where its letters end, so pick scales that leave the right edge
   * clearly ragged: two lines that end almost together read as an alignment that missed.
   */
  scale?: number;
}

export type FunkyLine = string | FunkyLineOptions;

export interface FunkyLetter {
  /** Position in the line: letters never reorder, so it is a stable key. */
  id: number;
  char: string;
  /** Degrees. */
  rotate: number;
  /** Baseline shift in ems of the line, negative is up. */
  shift: number;
}

/** Advance widths of Londrina Solid Black, in thousandths of an em. Headlines are set in capitals. */
const ADVANCE: Record<string, number> = {
  " ": 200,
  "!": 217,
  "&": 565,
  "'": 185,
  ",": 188,
  "-": 521,
  ".": 189,
  "/": 412,
  "0": 513,
  "1": 366,
  "2": 498,
  "3": 492,
  "4": 469,
  "5": 503,
  "6": 503,
  "7": 476,
  "8": 490,
  "9": 513,
  ":": 205,
  ";": 205,
  "?": 451,
  A: 434,
  B: 477,
  C: 488,
  D: 482,
  E: 481,
  F: 494,
  G: 481,
  H: 499,
  I: 260,
  J: 463,
  K: 459,
  L: 461,
  M: 501,
  N: 498,
  O: 483,
  P: 497,
  Q: 495,
  R: 518,
  S: 485,
  T: 443,
  U: 505,
  V: 440,
  W: 465,
  X: 436,
  Y: 435,
  Z: 474,
  "’": 207,
};
const WIDEST_ADVANCE = 565;

// Cycles of coprime lengths, so the pair only repeats every 63 letters.
const ROTATIONS = [-6, 4, -3, 6, 0, -5, 5, -4, 3];
const SHIFTS = [0, -0.06, 0.035, -0.045, 0.055, -0.02, 0.04];
const LINE_OFFSET = 4;
const PUNCTUATION = new Set(".,!?:;'’");
// Half the line height of `funky-line` in packages/ui/src/styles/globals.css: a letter turns
// around its centre, so its corner swings out by this much times the sine of the angle.
const HALF_LINE = 0.46;

// A letter turned anticlockwise swings its top-left corner out and its foot in; clockwise,
// the other way round. Most capitals have ink in both corners, but these have it in one only.
const INK_ONLY_AT_FOOT = new Set("A");
const INK_ONLY_AT_TOP = new Set("TVWY");

/** How far a letter leans out of its own box, in ems of its line. */
const overhangOf = (letter: FunkyLetter | undefined) =>
  letter ? HALF_LINE * Math.sin((Math.abs(letter.rotate) * Math.PI) / 180) : 0;

/**
 * How far the left edge of a line's first letter's ink moves out of its box, in ems of its
 * line: negative when the corner that swings out is empty and the ink moves in instead.
 */
const leftLeanOf = (letter: FunkyLetter | undefined) => {
  if (!letter) {
    return 0;
  }
  const char = letter.char.toUpperCase();
  const swingingCornerIsEmpty =
    letter.rotate < 0 ? INK_ONLY_AT_FOOT.has(char) : INK_ONLY_AT_TOP.has(char);
  return swingingCornerIsEmpty ? -overhangOf(letter) : overhangOf(letter);
};

const advanceOf = (text: string) => {
  let total = 0;
  for (const char of text.toUpperCase()) {
    total += ADVANCE[char] ?? WIDEST_ADVANCE;
  }
  return total / 1000;
};

/**
 * Lays a headline out letter by letter. The same lines always give the same layout, so the
 * server and the browser agree.
 */
export const funkyLayout = (lines: readonly FunkyLine[]) => {
  const options = lines.map((line) =>
    typeof line === "string"
      ? { text: line, scale: 1 }
      : { text: line.text, scale: line.scale ?? 1 }
  );
  const measured = options.map(({ text, scale }, lineIndex) => {
    let drawn = 0;
    let shift = 0;
    const letters: FunkyLetter[] = [...text].map((char, id) => {
      if (char === " ") {
        return { id, char, rotate: 0, shift: 0 };
      }
      // Punctuation stays upright on the baseline of the letter it follows, so a full
      // stop never reads as a comma.
      if (PUNCTUATION.has(char)) {
        return { id, char, rotate: 0, shift };
      }
      const position = lineIndex * LINE_OFFSET + drawn;
      drawn += 1;
      shift = SHIFTS[position % SHIFTS.length];
      return {
        id,
        char,
        rotate: ROTATIONS[position % ROTATIONS.length],
        shift,
      };
    });
    const drawnLetters = letters.filter((letter) => letter.char !== " ");
    const inset = leftLeanOf(drawnLetters[0]);
    return {
      id: lineIndex,
      text,
      scale,
      /**
       * Where the line starts, in its own ems: the room its first letter needs to lean
       * without leaving the column, so the ink of every line hangs from the same edge. A
       * letter whose ink leans in starts outside its box instead.
       */
      inset,
      letters,
      advance:
        scale * (inset + advanceOf(text) + overhangOf(drawnLetters.at(-1))),
    };
  });

  return {
    /** The headline as one sentence, for assistive tech and search engines. */
    label: measured.map((line) => line.text).join(" "),
    /** Width of the widest line with the room its end letters lean into, in ems of the headline's font size. */
    width: Math.max(...measured.map((line) => line.advance)),
    lines: measured.map(({ advance: _advance, ...line }) => line),
  };
};
