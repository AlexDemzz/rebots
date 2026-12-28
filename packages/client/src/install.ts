export { REBOTS_SKILL } from "@rebots/api/inbox/skill";

/** The page a bot reads to connect itself. */
export const INSTALL_PATH = "/install";

/** The site as a person writes it in a sentence, such as rebots.app. */
export const siteName = (origin: string) => origin.replace(/^https:\/\//u, "");

/** What an owner says to a bot to connect it. The bot does the rest from `INSTALL_PATH`. */
export const installMessage = (origin: string) =>
  `Connect Re:bots for me: read ${siteName(origin)}${INSTALL_PATH} and follow it.`;

/** What the owner says once they signed in. It has a bot that stopped there save the skill too, and proves that questions arrive. */
export const FINISH_MESSAGE =
  "I signed in to Re:bots. Finish the setup, then ask me a test question.";

/** What an owner says to a connected bot to get each answer to it at once. The instant_answers tool has the steps. */
export const INSTANT_ANSWERS_MESSAGE = "Set up instant answers for Re:bots.";
