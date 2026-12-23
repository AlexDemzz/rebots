import type { ItemAction } from "@rebots/db/inbox-types";

/**
 * Apple's guidance for a set of choices: three at most, and two on a line only when both are
 * short. The suggested one goes at the top of a stack or at the end of a line, which is also
 * the side a card is swiped to. What doesn't fit is in the full list, so the card keeps its room.
 */
export interface Arrangement {
  rows: ItemAction[][];
  /** Some answers are only in the full list. */
  isFolded: boolean;
}

export interface Room {
  width: number;
  height: number;
  fontScale: number;
}

const SHOWN_AT_MOST = 3;
/** Under this height, or with text this large, a third row would leave the card too little. Large text also has no room for two on a line. */
const SMALL_HEIGHT = 750;
const LARGE_TEXT = 1.3;
/** What stands beside the label of one of two buttons: margins, gap and padding. */
const AROUND_LABEL = 53;
const LETTER_WIDTH = 9.2;

const isDanger = ({ style }: ItemAction) => style === "danger";

const rowsAllowed = ({ height, fontScale }: Room) =>
  height < SMALL_HEIGHT || fontScale > LARGE_TEXT ? 2 : 3;

export const arrangeAnswers = (
  choices: ItemAction[],
  room: Room
): Arrangement => {
  const suggested = choices.find(({ style }) => style === "primary");
  const rest = choices.filter((choice) => choice !== suggested);
  // A dangerous one never takes the end of a line, where the suggested one is most of the time.
  const others = [
    ...rest.filter(isDanger),
    ...rest.filter((choice) => !isDanger(choice)),
  ];
  const lettersInHalf =
    (room.width / 2 - AROUND_LABEL) / (LETTER_WIDTH * room.fontScale);
  const inRows = (list: ItemAction[]) =>
    list.length === 2 &&
    room.fontScale <= LARGE_TEXT &&
    list.every(({ label }) => label.length <= lettersInHalf)
      ? [list]
      : list.map((choice) => [choice]);

  const paired = suggested ? [...others, suggested] : others;
  const stacked = suggested ? [[suggested], ...inRows(others)] : inRows(others);
  const oneLine = inRows(paired);
  const rows = oneLine.length === 1 ? oneLine : stacked;

  if (choices.length > SHOWN_AT_MOST || rows.length > rowsAllowed(room)) {
    // Showing one of the others would favor it for no reason but its place in the list.
    return { rows: suggested ? [[suggested]] : [], isFolded: true };
  }
  return { rows, isFolded: false };
};
