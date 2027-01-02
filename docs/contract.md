# The Re:bots contract

Any bot on any platform plugs in through this contract: **MCP in, webhook out**. The inbox has no code for a particular platform. A platform is a **source**: when an agent first connects, the consent page suggests the name the agent gives itself, with the logo of the platform its address belongs to, and the owner can change both. An app on the owner's computer has no address, so its name decides. The owner can also add a webhook for answers.

## Words

- **Source**: one platform, or one dispatcher routine on a platform. Holds the OAuth grants of the agents connected as it, and an optional reply webhook.
- **Bot**: a free label inside a source (`seo`, `grok/sales`). Not registered anywhere.
- **Item**: what a bot puts in the inbox, an ask or an update.
- **Ask**: one thing that waits on the owner's answer. One question, decision, approval or to-do. Never a bundle.
- **Update**: something the owner asked to receive and only has to read, such as a daily recap. Nothing waits on it.
- **Answer**: the owner's action id and/or free text, plus `by: "owner" | "default"`.

## In: the MCP server

`<inbox>/mcp`, Streamable HTTP, stateless, protected by OAuth 2.1 as the MCP spec describes:

1. Without a token, `/mcp` answers `401` with `WWW-Authenticate: Bearer resource_metadata="<inbox>/.well-known/oauth-protected-resource/mcp"`.
2. The client discovers the authorization server and registers, with a Client ID Metadata Document or dynamic client registration.
3. The owner signs in. The consent page shows the name the client gave itself and where its `redirect_uri` leads, and the owner picks the source the agent acts as or names a new one. Only an agent they let in before gets its source suggested.
4. Access tokens are bound to the `/mcp` resource, even if the agent leaves out `resource`, and carry that source. They refresh with `offline_access`.
5. The source's page lists its agents. Disconnecting one takes effect on its next call, which gets a `401`, and leaves what it filed.

The server's `instructions` carry the rules every bot follows, and the tool schemas come from the same validation the inbox runs, so they never drift from this page. A bot that connects from the message first takes what its platform's own directory lists, the plugin or else the connector, and adds the address only when nothing is listed. It saves a short skill too, unless a plugin brought it. Some clients only show the model the names of the tools: there, the owner's last message has the bot remember to file every question. It files each ask with `file_items`, asks the same question in chat, and calls `withdraw_item` when the owner answers there. The inbox doesn't keep an answer given in chat. Some clients never show the `instructions` to the model, so the tool descriptions and the results of `file_items` and `withdraw_item` repeat that part.

An answer given in the inbox doesn't wake a bot by itself. A webhook sends it at once. Without one, the bot reads it with `list_answers`. Which of the two a bot gets is settled while it connects: `/install` has it call `instant_answers` before its test question and say whether a webhook can start a routine of it. If one can, it creates that routine and the owner pastes the URL and the key. If not, and it can schedule its own runs, it creates a routine that calls `list_answers` 3 times a day, until someone deletes it: each check costs a run of the bot. If it can do neither, the owner tells it "Check my Re:bots answers." The results of `file_items` and `withdraw_item` also say when answers are ready for the bot, so a bot at work hears of them without a check.

| Tool | Does |
| --- | --- |
| `file_items` | Files one ask (`item`) or up to 25 asks (`items`). Returns each with its `outcome`, as JSON in the first content block. While one still waits, two more blocks remind the bot to ask in chat too, and say whether the source has a working webhook. |
| `post_update` | Posts one update. See [Updates](#updates). Returns it, with a reminder that what the bot needs from the owner goes in `file_items`. |
| `list_items` | This source's asks, oldest first. Filter by `status`, `bot`, `limit`. |
| `list_answers` | The pull route for sources without a webhook. The inbox remembers what was handed out, so there is no cursor to keep. `bot` keeps to one bot's asks: without it, they are those of every bot on the source. See [Pickup](#pickup-without-a-webhook). |
| `resolve_item` | The bot acted on an answer given in the inbox. The item moves to Done. An expired ask stays expired, so it can be asked again. |
| `withdraw_item` | The owner answered in chat, or the ask no longer matters. A pending answer delivery is cancelled. Returns the item, with its `answer` if the owner also answered in the inbox. |
| `instant_answers` | Sets up how answers reach the bot. `webhook` says whether a webhook can start a routine of it. Returns the steps for that: the routine a webhook starts and where the owner pastes its URL and key, or the routine that checks. The source keeps what the bot said, for the window that connects it. |

Each tool carries MCP annotations, so a client knows when to ask before a call. Only `list_items` is read-only: `list_answers` also marks the answers as picked up, and `instant_answers` keeps what the bot said. `file_items`, `post_update`, `resolve_item` and `withdraw_item` are marked destructive, because they replace or close something the owner may not have seen.

Outcomes of `file_items`:

- `created`: a new item.
- `updated`: this `bot` already filed the `dedupe_key` and the item is open. Its content is replaced. An answer the owner gives to the previous content is refused, and they are shown the new one.
- `reopened`: the item had expired or been withdrawn. It is open again.
- `already_answered`: the owner answered. The item comes back **with its answer**, so asking again never duplicates.

Errors come back as tool errors the bot can act on: a schema error names the field (`items.0.blocks.0: Unrecognized key: "curve"`), `bundled_asks` says how to split, and `quota_exceeded` that the inbox is full.

## Limits

- 120 calls a minute per source. Over it, `/mcp` answers `429` with `Retry-After`.
- 1,000 open asks per owner. A `file_items` call that would pass it files nothing.
- 1,000 unread updates per owner. A new edition of a series always fits.
- 50 sources per owner.

## Asks

What `file_items` takes.

| Field | Type | Notes |
| --- | --- | --- |
| `bot` | string, required | Who asks. |
| `dedupe_key` | string, required | Stable id of the ask. Unique per `bot`: two bots on one source can use the same one. |
| `title` | string ≤ 140, required | The ask itself. Two `?` in it is a 422. |
| `body` | string ≤ 2000 | Context, in the same [Markdown](#markdown) as a `markdown` block. Required with `blocks`. A list of several questions is a 422. |
| `blocks` | `Block[]` ≤ 8 | Evidence for the ask: text, numbers, a chart, a table. See [Blocks](#blocks). |
| `actions` | `[{id, label, style?}]` ≤ 6 | Buttons. For something only the owner can do, send one: "Done". `style`: `primary`, `danger`, `default`. Ids `dismissed`, `handled_elsewhere`, `text` are reserved. |
| `allow_text` | boolean, default `true` | Free-text reply allowed. |
| `default_action` | action id | Applied when `expires_at` passes without an answer, with no time to undo. Pick only one that leaves things as they are. Does nothing without `expires_at`. |
| `expires_at` | ISO 8601 | Deadline, for an ask an outside event makes useless after that time. It holds even if the owner snoozed the item, which comes back about 15 minutes before. Without `default_action`, the item expires and the bot is told: by webhook, or in `list_answers`. Expired is not a yes. |
| `open_url` | URL ≤ 2048 | The page or chat the ask is about, `http` or `https`. It is a button between the title and the body, named after its site: "Open npmjs.com". When the owner has to open it, write the address in the body too: older phone apps don't show the button on a card. |
| `context` | any JSON ≤ 8 KB | Echoed back with the answer. |

A title with two `?`, or a body or markdown block that lists several questions, is a `bundled_asks` error: file one item per ask.

## Updates

What `post_update` takes: `bot`, `title` (the news itself), `body` and `blocks` as for an ask, `open_url`, and:

| Field | Type | Notes |
| --- | --- | --- |
| `series` | string ≤ 200, required | Names the update, such as `daily-recap`. Unique per `bot`. It stays the same each time. |

- An update is in the inbox, after the asks. It sends no notification and isn't counted in the badge.
- A new edition takes the place of the last one, read or not, and is unread again. The same content sent twice changes nothing.
- "Got it" moves it to Done. The bot isn't told: there is nothing to act on.
- The owner can reply. The reply takes the way of any answer, with the `series` and a null `dedupe_key`, and that edition is kept: the next one is a new item.
- It can't be snoozed, and `resolve_item` leaves it: only the owner says it is read. `withdraw_item` takes it back.

## Markdown

`body` and the `markdown` block read the same way: bold, italic, code, lists and links. Plain text is fine too: line breaks, list numbers and `+`/`-` signs are kept, and HTML shows as written. A heading is a plain line, an image is a link, and a table goes in a `table` block. `title` is plain text.

## Blocks

`blocks` shows the owner the numbers behind an ask, or those of an update, rendered by the inbox. It's a closed catalog: anything outside it is an error naming the field, so a bot can fix it and retry. The inbox draws your numbers exactly as sent. It never smooths, interpolates, adds trends or invents targets.

- `body` is always shown above the blocks. Say in it what the blocks show. A `markdown` block is for words between two blocks or after them.
- In an ask, blocks are evidence. The answer buttons stay in `actions`.
- At most 8 blocks, 2 charts and 16,000 characters of JSON per item. Unknown fields are rejected, not ignored.
- Asking again with the same `dedupe_key` replaces the blocks. Leaving `blocks` out clears them.

| `type` | Fields |
| --- | --- |
| `markdown` | `text` ≤ 2000, in [Markdown](#markdown). |
| `stats` | `items`: 1 to 4 `{value ≤ 32, label ≤ 48, note? ≤ 64, tone?: "good" \| "bad" \| "neutral"}`. Labels are unique. |
| `chart` | `chart`: `line` \| `bar`, `title` ≤ 80, `unit` ≤ 24, `x`: 1 to 60 labels (2 for a line), `series`: 1 to 4 `{name, values}`, `target?`: `{value, label?}`, `better?`: `higher` \| `lower`. |
| `table` | `columns`: 1 to 6 unique names, one of which can be empty, `rows`: 1 to 20 rows of strings ≤ 120, numbers or `null`, one cell per column. |

Charts:

- `values` has one number per `x` label, oldest first. Use `null` for a missing reading. Numbers are JSON numbers: no `"$1,234"` or `"18%"`.
- Lines are straight between points, bars start at zero, and there is one y axis. Put different units in different charts.
- `target` draws one dashed reference line. `better: "lower"` flips the axis for ranks and positions.
- The owner can open the numbers as a table, so don't repeat them in a `table` block.

```json
"blocks": [
  { "type": "stats", "items": [
    { "value": "2/week", "label": "Signups", "note": "Goal: 5/week by Jan 15", "tone": "bad" },
    { "value": "420–460", "label": "Weekly impressions", "note": "Flat for 4 weeks" }
  ] },
  { "type": "chart", "chart": "line", "title": "Average position", "unit": "position",
    "better": "lower", "x": ["Nov 23", "Nov 30", "Dec 7", "Dec 14"],
    "series": [{ "name": "Position", "values": [3, 4, 2.4, 1] }] }
]
```

## Out: the reply webhook

When a source has a reply URL, each answer is POSTed there:

```json
{
  "eventId": "msg_…",
  "type": "inbox.item.answered",
  "occurredAt": "2026-12-20T13:15:49.419Z",
  "data": {
    "item_id": "itm_…",
    "dedupe_key": "pause-x-ads-w51",
    "series": null,
    "bot": "x",
    "title": "Pause the X ads campaign?",
    "answer": {
      "action": "pause",
      "action_label": "Pause",
      "text": null,
      "by": "owner"
    },
    "context": { "campaign": "x-q4" },
    "item": { "…": "the full item, as list_items returns it" }
  }
}
```

Other event types: `inbox.item.expired` (deadline passed, no default) and `inbox.test` (sent from the UI).

A request is authenticated in one of three formats, whatever the platform:

- `standard-webhooks`: `webhook-id`, `webhook-timestamp`, `webhook-signature: v1,<base64 HMAC-SHA256 of id.timestamp.body>`, per the [Standard Webhooks spec](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md). Secrets look like `whsec_…`.
- `bearer`: `Authorization: Bearer <token>`.
- `none`: the secret lives in the URL.

The owner pastes a URL and a key, and never picks a format: a key that starts with `whsec_` signs, any other one is a Bearer token, and without a key only the URL is used. A saved key is only ever sent to the URL it was entered for.

Turning it on sends an `inbox.test` event. Until one is accepted, the webhook is paused and answers stay with `list_answers`. A later test that meets an outage changes nothing.

Every request also carries `webhook-id` and `Idempotency-Key`, the same value as `eventId` in the body, which stay the same across retries, so receivers that dedupe by delivery id see each answer once.

Delivery:

- An owner's answer leaves about 8 seconds later. Until then it can be undone.
- `2xx` is delivered. `408`, `425`, `429` and `5xx` are retried after 1 min, 5 min, 30 min, 2 h, 5 h, 10 h, 10 h, 24 h and 24 h (about three days, ±10% jitter). Other `4xx` codes, and a saved secret that can't be used, fail at once and show in the UI with a Retry button.
- `401`, `403`, `404` and `410` pause the webhook until the owner turns it on again. Meanwhile answers go to `list_answers`.
- After the retries run out, the answer stays readable through `list_answers`.

## Pickup without a webhook

`list_answers` returns this, with a reminder to act on it in the same run. When asks were filed under several names and `bot` is left out, it also says how to tell another bot's from one's own, and to hand it over or leave it:

- `items`: answers and expired asks nobody has picked up yet, oldest first, up to `limit`. Each one is handed out once, even to two runs at the same time. An expired one has `status: "expired"` and no answer, and is listed for up to 7 days after its deadline. An answer shows up about 8 seconds after it was given, once it can no longer be undone.
- `unfinished`: answers picked up, or taken by the webhook, more than an hour ago and never resolved, for up to 7 days. The run that took them may have died before it acted.
- `waiting`: how many asks still need a later run: open and changed in the last 3 days, just answered, or left out of `items` by `limit`. With a working webhook, only the last ones count.

With a working webhook, `items` only holds what it didn't get. While it is paused, or once it is removed, `items` holds everything it was not done sending.

## Who answered

`answer.by` is `"owner"` when the owner answered, and `"default"` when the deadline passed and `default_action` was applied without them.
