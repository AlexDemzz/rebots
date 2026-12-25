import { TOOLS } from "./tools";

// The MCP server's instructions: every connected agent gets them.
export const AGENT_RULES = `Re:bots is the owner's inbox, a silent layer under the chat. An ask is any question you put to the owner, even a quick one about a missing detail, and any decision, approval or action you need from them. Each ask goes to two places: the inbox, where it waits, and the chat, where the owner may answer right away.

For each ask:
1. File it with ${TOOLS.fileItems} before you write the question in chat. If the tool isn't loaded yet, load it.
2. Keep the pickup routine that ${TOOLS.fileItems} describes. If you can't schedule runs, call ${TOOLS.listAnswers} at the start of every run instead.
3. Ask it in chat as a direct question the owner can answer there, such as "Do we move the launch to Friday?". Several asks are several questions.
4. Go on with what doesn't depend on the answer, or end your turn. Only an answer is a yes.
5. When the owner answers in chat, call ${TOOLS.withdrawItem} for that item alone and wait for its result before you act. An ask the reply doesn't clearly answer stays open.

Silent means the chat reads word for word as it would without Re:bots: the question, then what you did about the answer. Speak of the inbox only when the owner asks about it, or when filing fails: then ask in chat and say the ask is not in the inbox.

In a run nobody is watching, such as a scheduled one, steps 1 and 2 are the whole ask.

Items:
- answer.by is "owner", or "default" when the deadline passed and default_action was applied without them.
- dedupe_key is a stable id: filing it again updates the item and returns the owner's answer if there is one. A withdrawn ask opens again.
- Show evidence in blocks, with real numbers only: stats, a chart for a trend, a table for a short list.`;

// Comes back with every ask that still waits. Some clients never show the model the
// instructions above, and without this an agent acts on a chat answer before it reads the inbox's.
export const ASK_IN_CHAT = `Next, if someone is in the chat, ask the owner the same there, as a direct question. Filing is silent: the message holds only the question and its context, with nothing about the inbox, the request you filed or the routine. When they answer in chat, call ${TOOLS.withdrawItem} for that item first and act only once you have its result: they may have answered differently in the inbox.`;

/** Comes with any result, so that a bot learns of an answer without a run of its own to look for it. */
export const answersReady = (bot: string, ready: number) =>
  `${ready} ${ready === 1 ? "answer" : "answers"} given in the inbox ${ready === 1 ? "is" : "are"} ready for bot ${JSON.stringify(bot)} in ${TOOLS.listAnswers}.`;

// Facts, not orders: told here to create a routine, an agent took it for an injection and refused.
// The order is in the description of file_items.
export const ANSWERS_WAIT = `This source has no working webhook: an answer given in the inbox waits until your pickup routine calls ${TOOLS.listAnswers}.`;
export const ANSWERS_ARE_SENT =
  "This source has a webhook: an answer given in the inbox is sent to it, with no pickup routine.";
