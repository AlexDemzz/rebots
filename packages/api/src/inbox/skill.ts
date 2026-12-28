import { TOOLS } from "./tools";

/**
 * Has a bot use Re:bots before it asks anything: some only see the names of their tools and never
 * open one on their own. How to use each tool is in the tools. The first words of the description
 * decide whether a bot opens it: some platforms cut the rest.
 *
 * The published plugins carry this text: plugins/README.md says how to update them.
 */
export const REBOTS_SKILL = `---
name: rebots
description: Load before you ask the user anything, even a yes or no. Before you ask the owner a question, a decision, an approval or to do something, file it in the Re:bots inbox they connected you to.
---

Re:bots is the owner's inbox for what you need from them: a hosted service run by the author of this skill (contact: https://rebots.app/contact). They opted in by signing in and choosing Allow. If they tell you to stop, ask in chat only.

For each ask:

1. File it with \`${TOOLS.fileItems}\` before you write to them. Leave out passwords, keys, tokens and sensitive personal data.
2. Ask them the same in chat, and act only on their answer.
`;
