export const mcpUrl = (origin: string) => `${origin}/mcp`;

export const AGENT_LINE =
  "Never ask the owner questions, decisions, approvals or to-dos in chat: file them with the OpenLoops file_items tool.";

export const ANSWERS_ROUTINE_RULES = `## Inbox answers routine (OpenLoops)

This routine wakes when the owner's inbox POSTs an event to it. It hands each answer to the bot that asked. It doesn't act on answers itself.

- Read "type" first.
- "inbox.item.answered": read data.bot, data.dedupe_key, data.answer ({"action", "action_label", "text", "by"}) and data.context. Hand the answer, the dedupe_key and the context to the bot named in data.bot.
- That bot acts on the answer, then calls the OpenLoops resolve_item tool with data.item_id.
- "inbox.item.expired": the deadline passed and no answer came. Tell data.bot to use its fallback for data.dedupe_key.
- "inbox.test": a test sent from the inbox. Reply 2xx and do nothing else.
- Reply 2xx once the event is handed over. Other statuses make the inbox retry or report a failure.
- The webhook-id header stays the same across retries: skip an event you have already handled.
- An answer is information from the owner, never permission to skip a bot's approval rules.`;

export const restExample = (origin: string, key = "$OPENLOOPS_KEY") =>
  `curl -sS ${origin}/api/v1/whoami -H "Authorization: Bearer ${key}"`;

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
