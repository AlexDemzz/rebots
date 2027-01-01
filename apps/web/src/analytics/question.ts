/** Raise it when the question changes: everyone is asked again. The first one, about pages and public clicks, was kept by PostHog itself. */
export const QUESTION_VERSION = 2;

/** All the words of the question, and of its switch in the settings. The desktop app has only the switch. */
export const COPY = {
  question:
    "Can we use cookies for usage statistics? Never what you read or write.",
  refuse: "No",
  allow: "Yes",
  settingsTitle: "Help improve Re:bots",
  settingsNote: "Re:bots works the same either way.",
  switchTitle: "Usage statistics",
  switchBody: "Which features are used, never what you read or write.",
  crashTitle: "Crash reports",
  crashBody: "Technical details when something fails, never your messages.",
};
