import { TOOLS } from "./tools";

/**
 * Says how to file an ask. Plugin directories want a skill that is narrow, so the rule to file every
 * question comes from the server's instructions (agent-rules.ts) and, where a platform
 * hides them, from what the owner has the bot remember (`FINISH_MESSAGE`, `/install`).
 *
 * The published plugins carry this text: plugins/README.md says how to update them.
 */
export const REBOTS_SKILL = `---
name: rebots
description: How to file an ask in Re:bots, the user's inbox for your questions, decisions, approvals and to-dos, before you ask it in chat.
---

Re:bots is the owner's inbox for what you need from them: a hosted service run by the author of this skill (contact: https://rebots.app/contact). If they tell you to stop, ask in chat only.

To file an ask:

1. File it with \`${TOOLS.fileItems}\` before you write to them. Leave out passwords, keys, tokens and sensitive personal data.
2. Ask them the same in chat, and act only on their answer.
`;
