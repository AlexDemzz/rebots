import { TOOLS } from "./tools";

// For the owner to paste into a bot's standing instructions. It has to work alone: some
// clients never show the model the server's own instructions.
export const AGENT_LINE = `Re:bots is the owner's inbox. When you need an answer, a decision, an approval or an action from the owner, first file it with ${TOOLS.fileItems}, one item per ask. Then ask them the same question directly in chat, as you would without the inbox. If they answer in chat, call ${TOOLS.withdrawItem} for that item only, and wait for its result before you act: it shows whether they also answered in the inbox. If the two answers differ, ask which one stands. Anything unanswered stays in the inbox.`;

// The MCP server's instructions: every connected agent gets them.
export const AGENT_RULES = `Re:bots is the owner's inbox for the questions, decisions, approvals and to-dos their agents have for them. File each one with ${TOOLS.fileItems} so it waits there until the owner answers, even if you also ask it in chat.

- One item = one ask. Three questions are three items, filed together in one call.
- File first, then ask the same question directly in chat, so the owner can answer in either place. Don't wait for a reply: go on with what doesn't depend on it, or end your turn. No reply is not a yes. With no live chat, such as a scheduled run, filing is the whole ask.
- If the owner answers in chat, call ${TOOLS.withdrawItem} for that item and read what it returns before you act. Leave the asks they didn't clearly answer. If the item comes back with an answer, they also answered in the inbox: don't act twice, and if the two differ, ask which one stands.
- Before you file or ask again, check your open items and withdraw any the owner has clearly answered in chat. If you are not sure which ask a reply answers, leave the item open.
- dedupe_key is a stable id for the ask. Filing again with it updates the item, never duplicates it, and returns the owner's answer if there is one. A withdrawn ask opens again if you file it again, so don't refile what the owner already answered in chat.
- An item must make sense without the chat: put the context in body.
- Before asking, call ${TOOLS.listItems} with status ["open", "snoozed"] to see what is already waiting.
- Show the evidence behind an ask in blocks: stats for key numbers, a chart for a trend, a table for a short list, markdown for formatted text. Use real numbers only, and say in body what the blocks show.
- answer.by is "owner" when the owner answered, and "default" when the deadline passed and default_action was applied without them.
- Answers reach your platform's webhook when one is set. Whenever answers don't arrive by webhook (none set, paused, or late), call ${TOOLS.listAnswers} at the start of every run, with since set to the next_cursor from your last call. Skip items already resolved or withdrawn.
- Once you have acted on an answer from the inbox, call ${TOOLS.resolveItem}. If an ask no longer matters, call ${TOOLS.withdrawItem}.
- If filing fails, still ask in chat, and say the ask is not in the inbox.`;
