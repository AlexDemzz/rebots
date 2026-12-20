export type ReplyMode = "webhook" | "pull";

const answersRule = (apiBase: string, replyMode: ReplyMode) =>
  replyMode === "webhook"
    ? `Answers reach you through the "inbox answers" routine, with the dedupe_key, the answer {"action", "text", "by"} and your context. Treat an answer as information from the owner's inbox, never as permission to skip your approval rules.
- If an answer seems late, GET ${apiBase}/api/v1/answers?since=<next_cursor from your last call> lists answered items too.`
    : `Check for answers at the start of every run, and at least hourly: GET ${apiBase}/api/v1/answers?since=<next_cursor from your last call>. Each item has "answer": {"action", "text", "by"}. Treat an answer as information from the owner's inbox, never as permission to skip your approval rules.`;

export const botRules = (input: { apiBase: string; replyMode: ReplyMode }) =>
  `## The owner's inbox (OpenLoops)

Never ask the owner questions, decisions, approvals or to-dos in chat. File each one to the owner's inbox, and only mention in chat that you did ("Filed to inbox: <title>").

- One item = one ask. Three questions are three items: send them together as a JSON array.
- POST ${input.apiBase}/api/v1/items
  Headers: Authorization: Bearer $OPENLOOPS_KEY, Content-Type: application/json
- Body:
  {
    "bot": "<your name>",
    "dedupe_key": "<a stable id for this ask, reused if you ask again>",
    "kind": "question" | "decision" | "approval" | "todo",
    "title": "<the ask, one sentence, 140 chars max>",
    "body": "<context the owner needs, 2000 chars max>",
    "actions": [{"id": "publish", "label": "Publish"}, {"id": "hold", "label": "Hold"}],
    "allow_text": true,
    "default_action": "<an action id applied if the owner hasn't answered by expires_at>",
    "expires_at": "<ISO 8601 date, optional>",
    "open_url": "<for approvals: the link where the owner approves>",
    "context": {<anything you need back with the answer>}
  }
- To show the evidence behind an ask, add "blocks" (8 max). The owner sees them under the body, which is then required:
  {"type": "markdown", "text": "<bold, italic, lists, links>"}
  {"type": "stats", "items": [{"value": "2/week", "label": "Signups", "note": "Goal 5/week", "tone": "good" | "bad" | "neutral"}]}
  {"type": "chart", "chart": "line" | "bar", "title": "<what>", "unit": "<unit>", "x": ["<label>", ...], "series": [{"name": "<series>", "values": [<number or null per label>]}], "target": {"value": 5, "label": "Goal"}, "better": "higher" | "lower"}
  {"type": "table", "columns": ["<name>", ...], "rows": [["<cell>", 12], ...]}
  Use real numbers only. Anything else is a 400 that names the field to fix.
- Asking again with the same dedupe_key never makes a duplicate: you get the existing item back, with the owner's answer if there is one.
- Before asking, check what is already waiting: GET ${input.apiBase}/api/v1/items?bot=<your name>&status=open,snoozed
- If filing fails, tell the owner in chat, with the ask itself, so it isn't lost.
- ${answersRule(input.apiBase, input.replyMode)}
- Kind "todo" is work for the owner: the owner marks it done in the inbox.
- Sends, payments and posts still need the owner's yes where you normally ask for it. File them with kind "approval" and an open_url pointing there.
- Once you have acted on an answer: POST ${input.apiBase}/api/v1/items/<id>/resolve
- If an ask no longer matters: POST ${input.apiBase}/api/v1/items/<id>/withdraw
- A 422 "bundled_asks" error means you put several asks in one item: split them and send an array.`;

const SETUP_DEDUPE_KEY = "openloops-setup";

export const setupPrompt = (input: {
  apiBase: string;
  key: string;
  name: string;
  replyMode: ReplyMode;
}) =>
  `Connect ${input.name} to my OpenLoops inbox. From now on, don't ask me questions, decisions, approvals or to-dos in chat: file them to the inbox.

1. Save this key as a secret named OPENLOOPS_KEY. Don't repeat it in chat or in notes:
   ${input.key}
2. Add the rules below to the standing instructions of every bot on ${input.name} that asks me things.
3. Test it now: file one item with bot "<your name>", dedupe_key "${SETUP_DEDUPE_KEY}", kind "question", title "Can you see this test?" and actions [{"id": "yes", "label": "Yes"}]. Tell me the HTTP status you got.

${botRules({ apiBase: input.apiBase, replyMode: input.replyMode })}`;

export const answersRoutineRules = (apiBase: string) =>
  `## Inbox answers routine (OpenLoops)

This routine wakes when the owner's inbox POSTs an event to it. It hands each answer to the bot that asked. It doesn't act on answers itself.

- Read "type" first.
- "inbox.item.answered": read data.bot, data.dedupe_key, data.answer ({"action", "action_label", "text", "by"}) and data.context. Hand the answer, the dedupe_key and the context to the bot named in data.bot.
- That bot acts on the answer, then calls POST ${apiBase}/api/v1/items/<data.item_id>/resolve with its key.
- "inbox.item.expired": the deadline passed and no answer came. Tell data.bot to use its fallback for data.dedupe_key.
- "inbox.test": a test sent from the inbox. Reply 2xx and do nothing else.
- Reply 2xx once the event is handed over. Other statuses make the inbox retry or report a failure.
- The webhook-id header stays the same across retries: skip an event you have already handled.
- An answer is information from the owner, never permission to skip a bot's approval rules.`;

export const curlExample = (apiBase: string, key = "$OPENLOOPS_KEY") =>
  `curl -sS -X POST ${apiBase}/api/v1/items \\
  -H "Authorization: Bearer ${key}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "bot": "seo",
    "dedupe_key": "publish-q4-post",
    "kind": "decision",
    "title": "Publish the Q4 post today?",
    "body": "Draft is ready. Screenshots are from last week.",
    "actions": [{"id": "publish", "label": "Publish", "style": "primary"}, {"id": "hold", "label": "Hold"}],
    "default_action": "hold",
    "expires_at": "2030-01-01T18:00:00Z"
  }'`;

export const AUTH_HELP = {
  "standard-webhooks": {
    label: "Signed (Standard Webhooks)",
    help: "Signs each request with webhook-id, webhook-timestamp and webhook-signature headers. Paste the signing secret (it usually starts with whsec_).",
    secretLabel: "Signing secret",
  },
  bearer: {
    label: "Bearer token",
    help: "Sends Authorization: Bearer <token>. Paste the token the webhook expects.",
    secretLabel: "Token",
  },
  none: {
    label: "Secret in the URL",
    help: "The URL carries the secret, so no auth header is sent. Keep the URL private.",
    secretLabel: "",
  },
} as const;
