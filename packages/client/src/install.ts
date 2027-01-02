export { REBOTS_SKILL } from "@rebots/api/inbox/skill";

/** The page a bot reads to connect itself. */
export const INSTALL_PATH = "/install";

/** The site as a person writes it in a sentence, such as rebots.app. */
export const siteName = (origin: string) => origin.replace(/^https:\/\//u, "");

/** What an owner says to a bot to connect it. The bot does the rest from `INSTALL_PATH`. */
export const installMessage = (origin: string) =>
  `Connect Re:bots for me: read ${siteName(origin)}${INSTALL_PATH} and follow it.`;

/**
 * What the owner says once they signed in. In their own words, it has the bot file every question
 * from then on, also where the platform hides the server's instructions. It has a bot that stopped
 * there save the skill too, and proves that questions arrive.
 */
export const FINISH_MESSAGE =
  "I signed in to Re:bots. From now on, file every question you have for me there too, and remember that. Finish the setup, then ask me a test question.";

/** Has a connected bot set up its webhook, when it didn't while it was being connected. */
export const WEBHOOK_MESSAGE = "Set up the webhook for Re:bots.";

/** For a bot that said it has a webhook when there is none to find. */
export const CHECK_MESSAGE =
  "There is no webhook to paste. Call instant_answers on Re:bots again, with webhook false.";

/** Has a bot read at once the answers that wait for it. */
export const READ_ANSWERS_MESSAGE = "Check my Re:bots answers.";
