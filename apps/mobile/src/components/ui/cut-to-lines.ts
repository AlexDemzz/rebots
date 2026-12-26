export const LINES = 4;
export const ELLIPSIS = "… ";
export const MORE = "more";
const END = ELLIPSIS.length + MORE.length;

/** The first lines, ending on a whole word with room left for "… more". Nothing when all of it fits. */
export const cutToLines = (lines: string[]) => {
  if (lines.length <= LINES) {
    return null;
  }
  const last = (lines[LINES - 1] ?? "").trimEnd();
  const room = Math.max(...lines.map((line) => line.trimEnd().length));
  const fits = last.length + END <= room;
  const words = fits ? last : last.slice(0, room - END + 1);
  const whole = fits ? words : words.slice(0, words.lastIndexOf(" "));
  return lines.slice(0, LINES - 1).join("") + whole.replace(/[\s,.;:]+$/u, "");
};
