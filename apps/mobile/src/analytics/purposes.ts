/** What the owner of a phone is asked about, each on its own. */
export const PURPOSES = ["usage", "errors"] as const;
export type Purpose = (typeof PURPOSES)[number];

/** Raise it when a question changes: everyone is asked again. */
export const QUESTIONS_VERSION = 1;

/** All the words of the screen that asks, and of its switches in the settings. */
export const COPY = {
  title: "Help improve Re:bots?",
  footer:
    "The app works the same either way. Change this any time in Settings.",
  more: "Learn more",
  refuse: "Don’t allow",
  allow: "Allow",
  settingsTitle: "Help improve Re:bots",
  settingsFooter: "The app works the same either way.",
};

export const QUESTIONS: Record<Purpose, { title: string; body: string }> = {
  usage: {
    title: "Usage statistics",
    body: "Which features are used, never what you read or write.",
  },
  errors: {
    title: "Crash reports",
    body: "Technical details when something fails, never your messages.",
  },
};
