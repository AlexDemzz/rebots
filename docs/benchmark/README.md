# Visual benchmark: "human inbox for AI agents"

Goal: inform the UI of an inbox where many bots from many platforms file questions, decisions, approvals and to-dos for one owner, who answers with buttons or free text, and the answer goes back to the bot.

Method: public visuals only (live pages, README images, docs, launch posts). No sign-up, no login. Screenshots are in `screenshots/`. Where a live UI could not be captured, the README or marketing image was downloaded instead, and each section says which.

Honest limits:
- Nothing here was observed by operating a live app. Descriptions come from screenshots, READMEs and docs text. Hosted demos (dev.agentinbox.ai, the Approval Hub Vercel demo) were not driven.
- Trigger.dev, the Slack docs and the Superhuman shortcut sheet gave text only; I kept no screenshot of them (see each section).
- Slack Block Kit and Discord forum UIs are described from knowledge of the products plus the docs/blog page, not from a captured message.

## Screenshot index

| # | Product | File | Source type |
|---|---|---|---|
| 01 | LangChain Agent Inbox | `01-langchain-agent-inbox-list.png`, `01b-...-diagram.png` | README image |
| 02 | LangGraph Approval Hub | `02-langgraph-approval-hub-dashboard.png` | README image |
| 03 | 1claw-approvals-inbox | `03-1claw-inbox.png`, `03-1claw-confirm.png`, `03-1claw-arrival.png` | README images (fake local server) |
| 04 | Agent Approval Card | `04-agent-approval-card-devto-cover.png`, `04-agent-approval-card-demo.gif` | dev.to article images |
| 06 | gotoHuman | `06-gotohuman-docs-example-review.jpg` | docs image |
| 07 | Impri | `07-impri-home.png`, `07-impri-demo.gif` | live page capture + README GIF |
| 08 | Linear | `08-linear-inbox-1.png`, `08-linear-inbox-docs.png` | docs image + docs page capture |
| 09 | Slack | `09-slack-block-kit-buttons.png` | docs page capture (Block Kit reference) |
| 10 | Discord forums | `10-discord-forum-blog.png` | blog banner capture |

---

## 1. LangChain Agent Inbox

Link: https://github.com/langchain-ai/agent-inbox · hosted: https://dev.agentinbox.ai

![Agent Inbox list](screenshots/01-langchain-agent-inbox-list.png)
![Agent Inbox flow diagram](screenshots/01b-langchain-agent-inbox-diagram.png)

Source: README image (the hosted demo was not driven).

**What it looks like**
- Three-zone layout: left sidebar of "inboxes" (one per graph/assistant, each with a small icon and a kebab menu, plus "Add Inbox"), a top status-tab row, and a full-width list.
- List rows: bold title, one-line truncated description in grey, a green outlined "Requires Action" pill on the right, a timestamp, and a small blue unread dot on the left.
- Status tabs: All / Interrupted / Idle / Busy / Error. They are mapped to the agent's thread state, not to the human's workflow.
- Pagination is classic (page size select, Previous/Next). The URL carries inbox, offset, limit and status.
- Detail view (from the README schema, not captured): an action request (`action` + `args`), a description, and up to four response types, gated per interrupt by `allow_accept`, `allow_edit`, `allow_respond`, `allow_ignore`. The types are accept, edit the args, free-text response, ignore.

**Steal**
- Capability flags per item: the bot declares which of accept / edit / respond / ignore is allowed, and the UI shows only those controls.
- Four response verbs as the base vocabulary (accept, edit, respond, ignore).
- One unread dot plus one status pill is enough for a scannable row.
- Filter state in the URL.

**Avoid**
- Tabs named after agent runtime states (Idle, Busy). The owner cares about "what needs me", not what the agent is doing.
- Every row has the identical "Requires Action" pill, so it carries no information. In the screenshot all ten rows read the same.
- The inbox-per-bot sidebar does not scale to dozens of bots. Group by source as a filter, not as the main navigation.
- Offset pagination for a triage queue.

---

## 2. LangGraph Approval Hub

Link: https://github.com/suryamr2002/langgraph-approval-hub · demo: https://langgraph-approval-hub.vercel.app

![Approval Hub dashboard](screenshots/02-langgraph-approval-hub-dashboard.png)

Source: README image (the repo itself has a TODO to replace it with a real screenshot).

**What it looks like**
- Admin-dashboard style: left nav (Pending, Audit Log, Settings, Docs), four KPI cards on top (awaiting, escalated, approved today, average decision time), then tabs (All / Pending / Escalated), a filter bar (assignee, time chips, search), and a table.
- Table columns: agent name plus description, assignee, waiting time, status badge (red Escalated, green Approved), and a green "Review" button.
- Features per README: approve/reject with an optional note, escalation, email and Slack notifications, JSON audit log.

**Steal**
- Agent name as the row's bold lead, with the requested action as the grey line under it.
- "Waiting" duration as its own column, which makes staleness visible.
- Time-range chips (Today, Last 24h, Last 7d).
- Audit log as a first-class page.

**Avoid**
- KPI cards on top of the list. They push the work below the fold and show zeros when the queue is empty.
- A row that is simply "Review" for everything. The decision cannot be made from the row, so every item costs a click.
- A status column that mixes workflow state with outcome (the "Approved" row still sits in Pending with a "Review" button).
- Everything lives in a table, so it will not work on a phone.

---

## 3. 1claw-approvals-inbox

Link: https://github.com/Codrax/1claw-approvals-inbox

![Inbox](screenshots/03-1claw-inbox.png)
![High-risk confirm](screenshots/03-1claw-confirm.png)
![New request arrives](screenshots/03-1claw-arrival.png)

Source: README images (generated against a fake local server).

**What it looks like**
This is the closest match to what we are building, and the strongest example in the set.
- Master/detail in a dark theme. Left rail: Inbox with a count badge, History, Agents & rules, Notify targets. Middle: "Waiting on you (9)" with a filter field. Right: the selected item.
- Row anatomy: a coloured square icon by request type (key for secret access, dollar for payment, etc.), a title, a line `agent · category`, a risk chip (HIGH / MED), a thin countdown bar, a remaining-time label with an hourglass, and "asked 1m ago".
- Detail: icon + title, a chip row (`pending`, `high risk`, "agent declared tier 1, policy raised it"), a large countdown card ("8m 53s left", expires at, progress bar), "Requested by" card (agent name, its description, 4 approved / 0 rejected track record, "Rules for this agent" link), "Agent's reason" as a quote, "What it wants" in plain words, then an optional note field and the two buttons Reject `R` / Approve `A`.
- A permanent keyboard cheat-sheet in the sidebar: `A` approve, `R` reject, `J`/`K` next/previous. Shortcut hints are also printed on the buttons.
- High-risk approvals open a confirm modal that restates the item, requires a "I read the payload and the agent's reason" checkbox, and asks for a step-up credential.
- Live: polls every 5 s, new requests get a toast, a desktop notification, a short highlight, and the window title shows `(3)`. The footer says "checked 4s ago · every 5s".
- Items that cannot be decided here (money) are listed read-only with a button that opens the real site.

**Steal**
- Master/detail with `J`/`K`, `A`, `R` and visible hints on the buttons.
- Row = type icon + title + `source · kind` + risk chip + time left.
- Detail separates "what the agent says it wants" (summary) from "what will actually run" (payload) and from "agent's reason".
- Per-agent track record and a link to that agent's rules next to the request.
- A freshness footer ("checked 4s ago") and a count in the window title.
- A friction ladder: confirm step only for high risk.
- "View only" items for things that must be decided elsewhere.

**Avoid**
- Only two outcomes (approve / reject) plus a note. Our items also include questions with choices and free text.
- Expiry countdown on every row. It is right for security approvals but noisy for ordinary questions; show it only when a deadline exists.
- Polling every 5 s as the main freshness mechanism. Use push or SSE.
- Fully custom icon art per type does not scale to arbitrary sources.

---

## 4. Agent Approval Card

Link: https://dev.to/rifzankhan/stop-your-ai-agents-from-doing-stupid-things-i-open-sourced-a-react-ui-for-human-in-the-loop-5eek · repo: https://github.com/rifzankhan/agent-approval-card

![Approval card](screenshots/04-agent-approval-card-devto-cover.png)
![Approval card demo](screenshots/04-agent-approval-card-demo.gif)

Source: dev.to cover image and demo GIF.

**What it looks like**
- A single stateless React card (`<AgentApproval />`), not an inbox. Top: small caps "FINANCE AGENT REQUESTS APPROVAL", large action title, a "Destructive" red pill top right, and an orange warning line ("This cannot be reversed once the transaction clears").
- Sections as bordered boxes: "Why the agent wants this" (prose), "Parameters" as key/value rows with an "Edit Parameters" toggle (inline JSON edit before approving), and "Reason for rejection (optional)".
- Footer: a quiet grey Reject on the left and a solid Approve on the right, red for destructive risk.
- Risk levels change button colour and add warnings. Rejection never forces a reason.

**Steal**
- The card anatomy: eyebrow with the source, plain-language title, reason box, parameters, actions.
- Edit-in-place of the parameters before approving.
- Button colour follows risk; the Approve button turns red for destructive actions.
- Rejection with no mandatory reason.

**Avoid**
- A reason box that is always open and shows even though it applies only to Reject. Reveal it after choosing Reject.
- Raw JSON edits for non-technical owners; render typed fields when the schema is known.
- It is a component, not a workflow: no list, no status, no history.

---

## 5. Trigger.dev human-in-the-loop

Link: https://trigger.dev/human-in-the-loop-ai-agents · https://trigger.dev/docs/webhooks/slack · https://trigger.dev/docs/ai-chat/patterns/human-in-the-loop

Screenshot: none kept. The page is a plain-text, crawler-oriented article and the docs pages are code, so a capture shows no inbox UI.

**What it offers (from the page text)**
- No inbox of their own. Four ways to ask a human: waitpoint tokens (a task pauses until the token is completed or times out), `needsApproval` on a tool in `chat.agent` for approvals in your own chat UI, and built-in Slack and Linear approvals as of Trigger.dev 4.8.0 (Approve / Deny buttons, plus Block Kit replies).
- The waiting side is durable and free, which makes long waits (a week) viable.

**Steal**
- A token/ID per pending question with a timeout and a defined timeout outcome, so a bot is never blocked forever.
- Meeting the owner in Slack/Linear for the simple cases, with the inbox as the full view.

**Avoid**
- Treating the approval as a one-off callback with no history or list.

---

## 6. gotoHuman

Link: https://gotohuman.com · https://docs.gotohuman.com

![gotoHuman review form](screenshots/06-gotohuman-docs-example-review.jpg)

Source: docs image. The marketing page shows a blurred inbox and review pane; the live product needs sign-in, so only the docs image was kept (a first capture of the home page had the product mock blurred and was discarded).

**What it looks like**
- An "Agent Inbox" titled "You have 4 pending reviews", organised by workspace (e.g. "Acme Inc"). Each row shows an icon, `source › action` breadcrumbs, and a one-line description.
- A review is a form built from fields the developer defines, not a free-form card: title ("Send invite"), a context line ("You requested to schedule a team call…"), then typed fields: datetime picker, duration segmented control (15m / 30m / 1h), text, multi-line text, and invitee checkboxes. Footer: Reject (white) and Send (green), where the primary label is action-specific.
- Timestamp top right ("6 minutes ago"). Inline editing of any AI-proposed field. Notifications by email and Slack; the site also shows a manual trigger, webhooks and an MCP integration.

**Steal**
- Typed fields (date, segmented choice, checkboxes) so the owner answers a decision without typing.
- Action-specific primary label ("Send", not "Approve").
- A narrative sentence under the title saying what was requested.
- Edit the bot's proposal inline, then approve in one step.

**Avoid**
- Form-first design makes the simple yes/no case heavier than needed.
- Per-workspace framing; we are per-owner, many sources.

---

## 7. Impri

Link: https://impri.dev · https://github.com/sekera-radim/impri

![Impri hero](screenshots/07-impri-home.png)
![Impri demo](screenshots/07-impri-demo.gif)

Source: live marketing page capture plus the README demo GIF (the GIF is 960×540 and 4 MB; it shows the agent push, the inbox, the approval and the agent's execution).

**What it looks like**
- A dark card: a type pill (`payment.refund`), a bold summary ("Refund $84.00 — order #10432"), a quoted body with the key facts highlighted, then a footer with a status chip (Approved ✓) and Reject (secondary) / Approve (green primary). A stamp-style check with the action ID appears on approval.
- Notifications reach the owner in the web inbox, Slack, Telegram, Discord, email or phone. The copy says "approves, edits or rejects".
- The agent pushes an action and polls for the decision. The execution branch is reachable only after `status: "approved"`.

**Steal**
- Namespaced action types as pills (`payment.refund`), usable for filtering and routing rules.
- One-line summary with the amount/object up front.
- A "stamp" confirmation that makes the decision feel final.
- The contract: the decision is data the bot must read, and it reports the result back.

**Avoid**
- Marketing-grade dark gradients and glow are not an inbox design.
- It is a card, not a triage list; at volume, cards on their own do not scale.

---

## 8. Linear Inbox

Link: https://linear.app/docs/inbox · agents: https://linear.app/developers/agent-interaction

![Linear inbox](screenshots/08-linear-inbox-1.png)
![Linear docs page](screenshots/08-linear-inbox-docs.png)

Source: docs hero image and docs page. The agent "elicitation" UI could not be seen, because the developer page is text and the product needs sign-in. The developer page does name an `elicitation` activity type, so Linear agents can ask the user a question inside an issue; its visual was not available.

**What it looks like**
- Narrow list with two pill tabs: "Priority 4" and "Other 12" (counts inline). Priority is the notifications that need attention; Linear picks them by default and lets you customise.
- Row: round avatar of who triggered it, with a small badge for the reason (assigned arrow, quote for a mention, @ for mention, a chart for a project update), a title with a coloured dot for unread, a second line saying what happened ("Didier assigned the issue to you"), then on the right the issue status glyph and a relative time (1h, 4h, 13h).
- Read items dim. Actions: snooze, reminders, mark read, delete, quick search; display options.
- Linear itself appears as an actor (logo avatar) for automated notices, so a bot has the same identity treatment as a person.

**Steal**
- Two-bucket triage ("Priority" vs "Other") with counts, instead of many filters.
- Avatar + reason badge: who and why in one glyph.
- A sentence-style second line ("X asked you…").
- Dimmed read state, compact relative time, a status glyph at the right edge.
- Snooze ("remind me later") as a first-class action alongside done.

**Avoid**
- The inbox is notification-shaped: items cannot be answered inline. Ours must be answerable without leaving the list.

---

## 9. Slack approval messages (Block Kit)

Link: https://docs.slack.dev/messaging/creating-interactive-messages · https://docs.slack.dev/reference/block-kit/block-elements

![Slack Block Kit elements reference](screenshots/09-slack-block-kit-buttons.png)

Source: the Block Kit reference page, a catalogue rather than a rendered approval message. The screenshot is of limited visual value. Slack's docs cover what an approval message is made of; they do not show one rendered. This section is therefore from the docs text and general knowledge of Slack.

**What it looks like**
- A message from a bot (app name and icon as identity): a header or section block with the request in mrkdwn, a context block with small metadata, then an actions block with buttons. Typically one `primary` (green) and one `danger` (red) button; a button can carry a `confirm` dialog.
- After the click the app replaces the message (`chat.update` or `response_url`) so the buttons disappear and a line like "Approved by @alex · 12:04" remains. This is the lifecycle: the message itself is the record.
- Other input elements usable in the same message: static/external selects, radio buttons, checkboxes, date and time pickers, plain-text input in a modal. The current element catalogue also lists feedback buttons and a task card.

**Steal**
- Replace the buttons by the outcome line once decided (who, when, what), so a decided item cannot be answered twice.
- `primary` / `danger` button styles and optional confirm dialogs.
- The bot's name + avatar as the message author.
- Free text as a follow-up (modal) rather than always on screen.

**Avoid**
- Free text inside a message is awkward (a modal is needed); do better.
- Messages get buried in a channel feed with no queue and no "unanswered" filter.

---

## 10. Discord forum channels with tags

Link: https://discord.com/blog/forum-channels-space-for-organized-conversation · help: https://support.discord.com/hc/en-us/articles/6208479917079-Forum-Channels-FAQ

![Discord forum channels blog banner](screenshots/10-discord-forum-blog.png)

Source: blog banner. The support-center page was blocked by a Cloudflare "verify you are human" check and was not bypassed. The banner is an illustration (jars labelled Fish-Help, Fish-Swap, Fish-Rants, Off-Topic with "Solved" tags), not a UI screenshot, so the product description below is from the blog text and general knowledge.

**What it looks like**
- Each post is a titled thread with a first message; the list shows posts as cards (title, preview, tags, reply count, last activity), sortable by recent activity or creation date, filterable by tag.
- Tags (up to 20 per forum, with emoji, up to 5 per post) act as the lightweight state machine: moderators typically add "Solved" or "Open". A post can be required to carry a tag.
- A "Guidelines" block pinned at the top; pinned posts; a "Mark as solved" idiom.

**Steal**
- Tags as the only taxonomy (status, topic, source), with emoji and colour, filterable in one click.
- A "required tag" idea: every item must have a status.
- Sort by recent activity (so a follow-up from a bot floats an item back up).

**Avoid**
- Tags that anyone can invent produce noise; keep status as a fixed field and use tags only for topics.
- A conversational thread model for a single decision. We want one answer, not a discussion.

---

## 11. Bonus: Superhuman / keyboard-first triage

Link: https://superhuman.com/shortcuts (PDF, "Superhuman Mail Keyboard Shortcuts")

Screenshot: none kept. The only capture was a PDF viewer page rather than the product, and I did not keep it.

**Patterns from the shortcut sheet**
- Single-key actions on the selected conversation: `E` mark done, `H` remind me (snooze), `R` reply, `F` forward, `S` star, `U` mark unread, `#` trash, `L` label, `Z` undo.
- A command palette on `Cmd K`, search on `/`, "Ask AI" on `?`.
- `G` then a letter to jump between views (Inbox, Other, Starred, Done…). Select with `X`, extend with `Shift+J/K`, select all with `Cmd+A`.
- "Done" is the verb for finishing, not "archive"; the goal is inbox zero.

**Steal**
- `E`-style single key to finish an item, with `Z` undo shown as a toast, instead of confirmation dialogs.
- `H` snooze with a date picker.
- `X` + `Shift+J/K` multi-select for batch actions (dismiss all from one bot).
- `Cmd K` to do anything.
- Chords `G` then a letter for view switching.

**Avoid**
- Mixing letter shortcuts with a free-text field. Shortcuts must be disabled while typing, and `Esc` must leave the field.

---

## Synthesis: patterns to adopt

### Item list
1. **Master/detail, three columns on desktop** (sources and views / list / detail), single column on mobile. (1claw; Linear for density.) The list is the primary work surface; no KPI band above it.
2. **Row anatomy**: source avatar with kind badge (Linear) + bold title + one grey line of the form `<bot> · <what it asks>` + the *item type* chip (question / decision / approval / to-do) + relative time at the right + an unread dot. Add a deadline countdown only when one exists. A row should let the owner decide simple items without opening them.
3. **Two buckets with counts** at the top ("Needs you 7" / "Other 12") and one-click filters for source and type, with tags for topics. Status is a fixed set (open, snoozed, answered, expired), not free tags. (Linear, Discord.)

### Item detail
4. **Fixed detail anatomy**: bot identity and track record, then the plain-language ask, then the bot's reason (quoted), then the payload/proposal, then the response area. Keep "what the bot says it wants" and "what will actually run" visibly separate. (1claw, Agent Approval Card.)
5. **Bot-declared capabilities drive the controls.** The item says which responses are allowed (accept, edit, reply, ignore, choose one of N), and the UI renders only those. (Agent Inbox flags.) Use typed fields when the bot supplies a schema (gotoHuman) and a JSON editor only as a fallback.

### Actions and free-text reply
6. **Buttons first, text second.** Choices from the bot render as buttons with action-specific labels ("Send", "Merge"), not generic OK. A free-text reply is always available underneath as "Reply instead" unless the bot disallows it. Reject needs no reason; reveal the note field only after Reject or Edit. (Agent Approval Card, Slack.)
7. **Friction proportional to risk.** Normal items answer in one click with a short undo window; high-risk items get a confirm step that restates the item. Button colour follows risk (primary / danger). (1claw, Slack `confirm`.)
8. **Answered items collapse to an outcome line** ("Approved by you · 12:04 · note") and stay in history; buttons vanish so nothing can be answered twice. (Slack message replacement, Impri stamp.)

### Keyboard triage
9. **Keyboard-first**: `J`/`K` move, `Enter` open, a single key per primary action (`A`/`R` as in 1claw, or a number key per option for choice items), `E` done, `H` snooze, `Z` undo, `/` filter, `Cmd K` palette, `X` plus `Shift+J/K` for multi-select, `G` then a letter for views. Print the key on each button and keep a toggleable cheat-sheet. Disable single-key shortcuts while a text field has focus. (1claw, Superhuman.)

### Source and bot identity
10. **A bot is a first-class identity**: name, avatar, platform badge (LangGraph, Claude Code, n8n…), a one-line description, and a track record (answered / approved / rejected / expired counts) shown in the item detail with a link to its other items and rules. (1claw, Linear showing Linear itself as an actor.) Group by source as a filter, not as the main navigation (Agent Inbox's per-inbox sidebar does not scale).

### Freshness and notifications
11. **Show liveness and count**: unread dot per row, count in the tab/window title, a toast and a short highlight on arrival, and a quiet "updated 4s ago" indicator. Prefer push to polling. (1claw.)
12. **Meet the owner elsewhere, but keep the inbox as the record**: a push or Slack message with the same buttons for simple items, with the same item id so an answer from either place closes both. (Trigger.dev, Impri, gotoHuman.)

### Anti-patterns
- Agent-runtime tabs (Idle / Busy / Error) as the owner's navigation. (Agent Inbox)
- The same pill on every row, so it conveys nothing. (Agent Inbox's "Requires Action")
- A KPI header or dashboard chrome above the queue. (Approval Hub)
- A table-only layout with a "Review" button as the only affordance. (Approval Hub)
- Free-form user tags for status. (Discord)
- A chat thread per decision. (Discord)
- A notification inbox where items cannot be answered inline. (Linear)
- A permanently open "reason" box for a rejection. (Agent Approval Card)
- Offset pagination and 5 s polling for a live queue.
- Countdown bars and risk chips on items that have no deadline or no risk.
