# The OpenLoops contract

Any bot on any platform plugs in through this contract. The inbox has no code for a particular platform: a platform is a **source**, created in the inbox UI, with a key for filing and a reply route for answers.

## Words

- **Source**: one platform, or one dispatcher routine on a platform. Holds an ingest key (`olk_…`, stored hashed) and an optional reply webhook.
- **Bot**: a free label inside a source (`seo`, `grok/sales`). Not registered anywhere.
- **Item**: one ask that waits on the owner. One question, decision, approval or to-do. Never a bundle.
- **Answer**: the owner's action id and/or free text, plus `by: "owner" | "default"`.

## Filing

`POST /api/v1/items` with `Authorization: Bearer <ingest key>`. The body is one item or an array of up to 25.

| Field | Type | Notes |
| --- | --- | --- |
| `bot` | string, required | Who asks. |
| `dedupe_key` | string, required | Stable id of the ask. Unique per source. |
| `kind` | `question` \| `decision` \| `approval` \| `todo` | Defaults to `question`. |
| `title` | string ≤ 140, required | The ask itself. Two `?` in it is a 422. |
| `body` | string ≤ 2000 | Context, plain text. Required with `blocks`. A list of several questions is a 422. |
| `blocks` | `Block[]` ≤ 8 | Evidence for the ask: text, numbers, a chart, a table. See [Blocks](#blocks). |
| `actions` | `[{id, label, style?}]` ≤ 6 | Buttons. `style`: `primary`, `danger`, `default`. Ids `dismissed`, `handled_elsewhere`, `text` are reserved. |
| `allow_text` | boolean, default `true` | Free-text reply allowed. |
| `default_action` | action id | Applied when `expires_at` passes without an answer. |
| `expires_at` | ISO 8601 | Deadline. Without `default_action`, the item expires and the bot is told. |
| `open_url` | URL | Where the owner acts natively. The primary button for approvals. |
| `context` | any JSON ≤ 8 KB | Echoed back with the answer. |

Responses:

- `201 {outcome: "created", item}`: new item.
- `200 {outcome: "updated" | "reopened" | "already_answered", item}`: the `dedupe_key` exists. An open item is updated, an expired or withdrawn one reopens, an answered one comes back **with its answer**, so asking again never duplicates.
- Arrays answer `{items: [{outcome, item}]}`.
- `422 bundled_asks`: several asks in one item. Split them into an array.
- `400 invalid_request`: details are in `error.details`.

## Blocks

`blocks` shows the owner the evidence behind an ask, rendered by the inbox. It's a closed catalog: anything outside it is a `400` naming the field, so a bot can fix it and retry. The inbox draws your numbers exactly as sent. It never smooths, interpolates, adds trends or invents targets.

- `body` stays plain text and is always shown above the blocks. Say in it what the blocks show.
- Blocks are evidence, not a report. The answer buttons stay in `actions`.
- At most 8 blocks, 2 charts and 16,000 characters of JSON per item. Unknown fields are rejected, not ignored.
- Asking again with the same `dedupe_key` replaces the blocks. Leaving `blocks` out clears them.

| `type` | Fields |
| --- | --- |
| `markdown` | `text` ≤ 2000. Bold, italic, inline code, lists and `https` links. Headings, images and HTML are dropped. |
| `stats` | `items`: 1 to 4 `{value ≤ 32, label ≤ 48, note? ≤ 64, tone?: "good" \| "bad" \| "neutral"}`. Labels are unique. |
| `chart` | `chart`: `line` \| `bar`, `title` ≤ 80, `unit` ≤ 24, `x`: 1 to 60 labels (2 for a line), `series`: 1 to 4 `{name, values}`, `target?`: `{value, label?}`, `better?`: `higher` \| `lower`. |
| `table` | `columns`: 1 to 6 unique names, `rows`: 1 to 20 rows of strings ≤ 120, numbers or `null`, one cell per column. |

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

## Reading

- `GET /api/v1/items?status=open,snoozed&bot=seo&limit=50`: this source's items.
- `GET /api/v1/items/:id`: one item.
- `GET /api/v1/answers?since=<cursor>`: answered items, oldest first. Pass the returned `next_cursor` next time. This is the pull route for platforms without inbound webhooks.
- `GET /api/v1/whoami`: checks the key.

## Closing

- `POST /api/v1/items/:id/resolve`: the bot acted on the answer. The item moves to Done.
- `POST /api/v1/items/:id/withdraw`: the ask no longer matters. A pending answer delivery is cancelled.

## Answers back (webhook)

When a source has a reply URL, each answer is POSTed there:

```json
{
  "type": "inbox.item.answered",
  "occurredAt": "2026-12-20T13:15:49.419Z",
  "data": {
    "item_id": "itm_…",
    "dedupe_key": "pause-x-ads-w51",
    "bot": "x",
    "title": "Pause the X ads campaign?",
    "answer": { "action": "pause", "action_label": "Pause", "text": null, "by": "owner" },
    "context": { "campaign": "x-q4" },
    "item": { "…": "the full item, as GET returns it" }
  }
}
```

Other event types: `inbox.item.expired` (deadline passed, no default) and `inbox.test` (sent from the UI).

Auth is chosen per source, from a closed list of formats, not platforms:

- `standard-webhooks`: `webhook-id`, `webhook-timestamp`, `webhook-signature: v1,<base64 HMAC-SHA256 of id.timestamp.body>`, per the [Standard Webhooks spec](https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md). Secrets look like `whsec_…`.
- `bearer`: `Authorization: Bearer <token>`.
- `none`: the secret lives in the URL.

Every request also carries `webhook-id` and `Idempotency-Key`, which stay the same across retries, so receivers that dedupe by delivery id see each answer once.

Delivery:

- An owner's answer leaves about 8 seconds later. Until then it can be undone.
- `2xx` is delivered. `408`, `425`, `429` and `5xx` are retried after 1 min, 5 min, 30 min, 2 h, 5 h, 10 h, 10 h, 24 h and 24 h (about three days, ±10% jitter). Other `4xx` codes fail at once and show in the UI with a Retry button.
- `410` pauses replies for the source until the owner saves the webhook again.
- After the retries run out, the answer stays readable through `/answers`.

## Approvals

An answer is information from the owner's inbox. It is not a signature. Bots keep asking for sends, payments and posts where they normally do. They file the approval with `kind: "approval"` and `open_url` pointing there, and resolve the item once it is done. The owner can mark it **Done there** from the inbox.
