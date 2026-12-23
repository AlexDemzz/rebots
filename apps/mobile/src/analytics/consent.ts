import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";

import { POSTHOG } from "@/lib/env";

import { PURPOSES, QUESTIONS_VERSION } from "./purposes";
import type { Purpose } from "./purposes";

const KEY = "rebots-consent";
/** The CNIL's six months, for a yes and a no alike. The site keeps its own as long. */
const LASTS_MS = 180 * 24 * 60 * 60 * 1000;

interface Answer {
  isAllowed: boolean;
  /** When it was given, in milliseconds. */
  at: number;
  /** The `QUESTIONS_VERSION` it answers. */
  version: number;
}

type Answers = Partial<Record<Purpose, Answer>>;

const read = (): Answers => {
  try {
    return JSON.parse(Storage.getItemSync(KEY) ?? "{}");
  } catch {
    return {};
  }
};

let answers = read();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Null until it is answered, and again once the answer is too old or was to another question. */
const answerTo = (purpose: Purpose) => {
  const answer = answers[purpose];
  return answer &&
    answer.version === QUESTIONS_VERSION &&
    Date.now() - answer.at < LASTS_MS
    ? answer.isAllowed
    : null;
};

export const isAllowed = (purpose: Purpose) => answerTo(purpose) === true;

export const answerConsent = (purpose: Purpose, allowed: boolean) => {
  answers = {
    ...answers,
    [purpose]: {
      isAllowed: allowed,
      at: Date.now(),
      version: QUESTIONS_VERSION,
    },
  };
  Storage.setItemSync(KEY, JSON.stringify(answers));
  for (const listener of listeners) {
    listener();
  }
};

const hasQuestions = () =>
  POSTHOG !== null && PURPOSES.some((purpose) => answerTo(purpose) === null);

/** Closing the questions means no to what was left unanswered. */
export const refuseTheRest = () => {
  for (const purpose of PURPOSES) {
    if (answerTo(purpose) === null) {
      answerConsent(purpose, false);
    }
  }
};

export const useConsent = (purpose: Purpose) =>
  useSyncExternalStore(subscribe, () => answerTo(purpose));

/** Something is still to be asked. Never in a build that reports nothing. */
export const useHasQuestions = () =>
  useSyncExternalStore(subscribe, hasQuestions);

export const onConsentChange = subscribe;
