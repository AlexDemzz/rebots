import { TOOLS } from "./tools";

// The MCP server's instructions: every connected agent gets them.
export const AGENT_RULES = `Re:bots is the owner's inbox. An ask is any question you put to the owner, even a quick one about a missing detail, and any decision, approval or action you need from them. Each ask goes to two places: the inbox, where it waits, and the chat, where the owner may answer right away.

For each ask:
1. File it with ${TOOLS.fileItems} before you write the question in chat. If the tool isn't loaded yet, load it. One item = one ask, with the context in body so it makes sense without the chat.
2. Ask it in chat as a direct question the owner can answer there, such as "Do we move the launch to Friday?". Several asks are several questions.
3. Go on with what doesn't depend on the answer, or end your turn. Only an answer is a yes.
4. When the owner answers in chat, call ${TOOLS.withdrawItem} for that item alone and wait for its result before you act. If the result carries an answer, they also answered in the inbox: if the two differ, ask which one stands. An ask the reply doesn't clearly answer stays open.

In a run nobody is watching, such as a scheduled one, step 1 is the whole ask. If filing fails, ask in chat and say the ask is not in the inbox.

Answers from the inbox:
- They reach your platform's webhook if one is set. Otherwise call ${TOOLS.listAnswers} at the start of every run, with since set to your last next_cursor. Skip items already resolved or withdrawn.
- answer.by is "owner", or "default" when the deadline passed and default_action was applied without them.
- Once you have acted on one, call ${TOOLS.resolveItem}.

Filing:
- ${TOOLS.listItems} with status ["open", "snoozed"] shows what already waits. Withdraw what no longer matters.
- dedupe_key is a stable id: filing it again updates the item and returns the owner's answer if there is one. A withdrawn ask opens again.
- Show evidence in blocks, with real numbers only: stats, a chart for a trend, a table for a short list.`;

// Comes back with every ask that still waits. Some clients never show the model the
// instructions above, and without this an agent acts on a chat answer before it reads the inbox's.
export const ASK_IN_CHAT = `Now ask the owner the same in chat, as a direct question they can answer there, if someone is in the chat. When they answer in chat, call ${TOOLS.withdrawItem} for that item first and act only once you have its result: they may have answered differently in the inbox.`;
