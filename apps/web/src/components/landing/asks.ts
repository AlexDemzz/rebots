/** The asks that come back from one drawing of the page to the next, and in the inbox preview. */
export const ASKS = [
  {
    title: "Publish the 12 rewritten titles?",
    bot: "seo",
    source: "Muse",
  },
  {
    title: "Refund order 4821?",
    bot: "support",
    source: "Claude Duet",
  },
  {
    title: "Launch on the 14th or the 21st?",
    bot: "chief",
    source: "OpenBot",
  },
] as const;

export const [TITLES, REFUND, LAUNCH] = ASKS;
