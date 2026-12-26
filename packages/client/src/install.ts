export { REBOTS_SKILL } from "@rebots/api/inbox/skill";

/** The page a bot reads to connect itself. */
export const INSTALL_PATH = "/install";

/** What an owner says to a bot to connect it. The bot does the rest from `INSTALL_PATH`. */
export const installMessage = (origin: string) =>
  `Connect Re:bots for me: read ${origin.replace(/^https:\/\//u, "")}${INSTALL_PATH} and follow it.`;
