import { z } from "zod";

import { QUESTION_VERSION } from "./question";

const KEY = "rebots-consent";
const DAY_MS = 24 * 60 * 60 * 1000;
/** The CNIL's six months, for a yes and a no alike. The phone apps keep theirs as long. */
const LASTS_MS = 180 * DAY_MS;

export type Choice = "pending" | "granted" | "denied";

const answerSchema = z.object({
  isAllowed: z.boolean(),
  /** When it was given, in milliseconds. */
  at: z.number(),
  /** The `QUESTION_VERSION` it answers. */
  version: z.number(),
});
type Answer = z.infer<typeof answerSchema>;

/** Holds the answer of a browser that saves nothing, for as long as the page is open. */
let unsaved: Answer | null = null;

const read = (): Answer | null => {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? answerSchema.parse(JSON.parse(saved)) : unsaved;
  } catch {
    return unsaved;
  }
};

const timeLeft = ({ at, version }: Answer) => {
  const age = Date.now() - at;
  return version === QUESTION_VERSION && age >= 0 ? LASTS_MS - age : 0;
};

/** Read again each time: another tab can change the answer, and it gets too old by itself. */
export const readChoice = (): Choice => {
  const answer = read();
  if (!answer || timeLeft(answer) <= 0) {
    return "pending";
  }
  return answer.isAllowed ? "granted" : "denied";
};

/** How many days the answer still counts. */
export const daysLeft = () => {
  const answer = read();
  return answer ? Math.ceil(timeLeft(answer) / DAY_MS) : 0;
};

export const saveAnswer = (isAllowed: boolean, at = Date.now()) => {
  const answer = { isAllowed, at, version: QUESTION_VERSION };
  try {
    localStorage.setItem(KEY, JSON.stringify(answer));
    unsaved = null;
  } catch {
    unsaved = answer;
  }
};
