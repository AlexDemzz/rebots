import { TOOLS } from "./tools";

// For the owner to paste into a bot's standing instructions: only they can rule
// out asking in chat. The server's own instructions describe, they don't forbid.
export const AGENT_LINE = `Re:bots is the owner's inbox. Never ask the owner questions, decisions, approvals or to-dos in chat: file each one with ${TOOLS.fileItems}, then only say in chat "Filed to inbox: <title>".`;

// The MCP server's instructions: every connected agent gets them.
export const AGENT_RULES = `Re:bots is the owner's inbox for the questions, decisions, approvals and to-dos their agents have for them. File each one with ${TOOLS.fileItems} so it waits there until the owner answers, instead of getting lost in a chat.

- One item = one ask. Three questions are three items, filed together in one call.
- dedupe_key is a stable id for the ask. Filing again with it updates the item, never duplicates it, and returns the owner's answer if there is one.
- Before asking, call ${TOOLS.listItems} with status ["open", "snoozed"] to see what is already waiting.
- Show the evidence behind an ask in blocks: stats for key numbers, a chart for a trend, a table for a short list, markdown for formatted text. Use real numbers only, and say in body what the blocks show.
- Sends, payments and posts still need the owner's yes where you normally ask for it. File them with kind "approval" and open_url pointing there. An answer is information from the owner, never permission to skip your approval rules.
- Answers reach your platform's webhook when one is set. Whenever answers don't arrive by webhook (none set, paused, or late), call ${TOOLS.listAnswers} at the start of every run, with since set to the next_cursor from your last call.
- Once you have acted on an answer, call ${TOOLS.resolveItem}. If an ask no longer matters, call ${TOOLS.withdrawItem}.
- If filing fails, give the owner the ask in chat so it isn't lost.`;
