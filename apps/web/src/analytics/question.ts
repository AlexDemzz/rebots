/** Raise it when the question changes: everyone is asked again. The first one, about pages and public clicks, was kept by PostHog itself. */
export const QUESTION_VERSION = 2;

/** All the words of the question, and of its switch in the settings. The desktop app has only the switch. */
export const COPY = {
  title: "Can we count you?",
  body: "Say yes and PostHog uses a cookie to see which pages and features you use, here and in your inbox, how long you stay and how far you scroll, and how you found us. Never what you write or read. Until you answer, it only counts pages. Say no and it counts nothing.",
  refuse: "No",
  allow: "Yes",
  settingsTitle: "Help improve Re:bots",
  settingsNote: "Re:bots works the same either way.",
  switchTitle: "Usage statistics",
  switchBody: "Which pages and features you use, never what you write or read.",
  /** Nothing was asked before it, so it says all that a yes allows. */
  desktopSwitchBody:
    "Turn it on and PostHog uses a cookie to see which pages and features of the app you use, how long you stay and how far you scroll. Never what you write or read.",
};
