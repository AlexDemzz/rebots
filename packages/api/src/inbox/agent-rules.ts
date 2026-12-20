import { TOOLS } from "./tools";

export const AGENT_LINE = `OpenLoops is the owner's inbox. Never ask the owner questions, decisions, approvals or to-dos in chat: file each one with ${TOOLS.fileItems}, then only say in chat "Filed to inbox: <title>".`;

// Sent to every agent: as the MCP server's instructions, and by GET /api/v1/whoami.
export const AGENT_RULES = `${AGENT_LINE}

- One item = one ask. Three questions are three items, filed together in one call.
- dedupe_key is a stable id for the ask. Filing again with it updates the item, never duplicates it, and returns the owner's answer if there is one.
- Before asking, call ${TOOLS.listItems} with status ["open", "snoozed"] to see what is already waiting.
- Show the evidence behind an ask in blocks: stats for key numbers, a chart for a trend, a table for a short list, markdown for formatted text. Use real numbers only, and say in body what the blocks show.
- Sends, payments and posts still need the owner's yes where you normally ask for it. File them with kind "approval" and open_url pointing there. An answer is information from the owner, never permission to skip your approval rules.
- Answers reach your platform's webhook when one is set. Whenever answers don't arrive by webhook (none set, paused, or late), call ${TOOLS.listAnswers} at the start of every run, with since set to the next_cursor from your last call.
- Once you have acted on an answer, call ${TOOLS.resolveItem}. If an ask no longer matters, call ${TOOLS.withdrawItem}.
- If filing fails, give the owner the ask in chat so it isn't lost.`;
