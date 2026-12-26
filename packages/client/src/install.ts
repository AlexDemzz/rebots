import { TOOLS } from "@rebots/api/inbox/tools";

/** The page a bot reads to connect itself. */
export const INSTALL_PATH = "/install";

/** What an owner says to a bot to connect it. The bot does the rest from `INSTALL_PATH`. */
export const installMessage = (origin: string) =>
  `Connect Re:bots for me: read ${origin.replace(/^https:\/\//u, "")}${INSTALL_PATH} and follow it.`;

/**
 * Tells a bot to use Re:bots before it asks anything: some only see the names of their tools and
 * never open it on their own. The published plugins carry this same text.
 */
export const REBOTS_SKILL = `---
name: rebots
description: Before you ask the owner a question, a decision, an approval or to do something, file it in their Re:bots inbox. Use it for every ask, even a yes or no.
---

Load the Re:bots MCP tools and follow the description of \`${TOOLS.fileItems}\`. It says how to file the ask, ask it in chat and pick up the answer.
`;
