// Sent to every agent: as the MCP server's instructions, and by GET /api/v1/whoami.
export const AGENT_RULES = `OpenLoops is the owner's inbox. Never ask the owner questions, decisions, approvals or to-dos in chat: file each one with file_items, then only say in chat "Filed to inbox: <title>".

- One item = one ask. Three questions are three items, filed together in one call.
- dedupe_key is a stable id for the ask. Filing again with it updates the item, never duplicates it, and returns the owner's answer if there is one.
- Before asking, call list_items with status ["open", "snoozed"] to see what is already waiting.
- Show the evidence behind an ask in blocks: stats for key numbers, a chart for a trend, a table for a short list, markdown for formatted text. Use real numbers only, and say in body what the blocks show.
- Sends, payments and posts still need the owner's yes where you normally ask for it. File them with kind "approval" and open_url pointing there. An answer is information from the owner, never permission to skip your approval rules.
- Answers reach your platform's webhook. Without a webhook, call list_answers at the start of every run, with since set to the next_cursor from your last call.
- Once you have acted on an answer, call resolve_item. If an ask no longer matters, call withdraw_item.
- If filing fails, give the owner the ask in chat so it isn't lost.`;
