# OpenLoops: shared context for reviewers

You are one of three independent reviewers. **Read-only**: do not edit, create or delete any file in the repo, do not start or stop servers, do not commit. Your final message is your review.

## What it is

OpenLoops is one inbox for everything the owner's bots are waiting on. The owner runs many bots on several agent platforms (OpenBot, Grok Bot, more later). Bots used to message the owner with bundles ("1. … 2. … 3. …"). The owner answered some, the rest got lost, and open loops caused errors. Now:

- Bots file **one item per ask** over HTTPS: `kind` is question, decision, approval or to-do. Each item has a title, a body, up to 6 action buttons, an optional free-text reply, an optional deadline with a default action, an `open_url` and an opaque `context`. The server rejects bundled asks with a 422.
- The owner answers with a button (keys 1–6), free text (R, then ⌘Enter), snooze (H), dismiss (D) or undo (Z, within ~8 s).
- The answer goes back to the bot that asked, as a signed webhook (Standard Webhooks, Bearer or a secret URL) retried for about 3 days, or the bot pulls it from `/api/v1/answers`.
- Hard rule: **no platform-specific code**. A platform is a "source" configured in the UI: an ingest key, plus an optional reply webhook with a generic auth format. Onboarding is a 4-step wizard: Name it → Route answers → Teach the bots (key + rules text + curl) → Check.
- Approvals (sends, payments, posts) are never approved by the inbox. The item points to the platform with "Open in …" and "Done there".
- Views: Needs you, Snoozed, Waiting on bots, Done. Phone push goes through ntfy. Desktop: browser notifications and an Electron wrapper (dock badge from the title count, ⌘⇧O to show).

## Stack

TanStack Start, tRPC and TanStack Query, TanStack Form, TanStack Hotkeys, zod, Drizzle on Cloudflare D1, Better Auth, Tailwind v4, shadcn components built on ui-sdk (style `ui-sdk-mira`, a dense look with text-xs as the base size). Lint is Ultracite with the shadcn plugin.

## Where to look

- Repo: /Users/alexandrejoly/Documents/git-repositories/openloops. Read README.md, docs/contract.md, AGENTS.md and CLAUDE.md first.
- UI code: apps/web/src (routes/_auth/inbox.tsx, components/inbox/*, components/app-shell.tsx, routes/_auth/sources/*, components/sources/*, routes/_auth/settings.tsx, routes/login.tsx). The shared primitives are in packages/ui/src/components and the tokens in packages/ui/src/styles/globals.css. The desktop app is in apps/desktop.
- Domain and API: packages/api/src/inbox/*, packages/api/src/routers/*.
- A product benchmark of comparable tools, with screenshots, is in docs/benchmark/README.md.
- Screenshots of the current build are in /tmp/ol-shots/*.png (01 empty inbox, 02 wizard answers, 04 teach bots, 05 inbox, 06 decision, 07 approval, 08 toast, 09 waiting).
- Live app: http://localhost:3001. Sign in with alex@openloops.test / openloops-demo-pass (local test account). It holds a source "OpenBot" with a few items. You may click around with the agent-browser CLI (`agent-browser --session <your-name> open http://localhost:3001/login`). Do not delete the source, rotate its key or change its webhook. Close your browser session when done.
- Another agent is reformatting code for lint right now, so line numbers may shift a little. Cite file:line as best you can.

## The owner's bar

"Please avoid AI slop." Concretely: no decorative gradients, glows, glassmorphism or emoji. No marketing filler ("Supercharge your workflow"). No icon in a tinted circle on every empty state. No badges on everything, no cards nested in cards, no uniform over-rounding. Every pixel and word must earn its place. The reference bar is Linear, Superhuman, Things and Raycast: fast, dense, keyboard-first, quiet.
