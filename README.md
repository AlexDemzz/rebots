# OpenLoops

One inbox for everything your bots are waiting on. Bots from any platform (OpenBot, Grok Bot, n8n, a cron script) file their questions, decisions, approvals and to-dos as separate items. You answer with a button, a key or a sentence, and the answer goes back to the bot that asked.

It exists because a bot that sends "1. … 2. … 3. …" in a chat gets two answers and loses the third. Here every point is its own item with a status, and it stays in front of you until it is answered, expired, withdrawn or resolved.

## How it plugs in

- No adapter per platform. A platform is a **source** with a key and, optionally, a reply webhook. Everything is configured in the UI (Sources › Connect a platform).
- **MCP in:** bots connect to the remote MCP server at `/mcp` with the source key. Its tools file, list and close items, and its instructions carry the rules. Bundled asks come back as an error that tells the bot to split them.
- **Webhook out:** answers go back as a signed webhook (Standard Webhooks, Bearer or a secret URL), retried for about three days. Bots without inbound webhooks pick them up with `list_answers`.
- A REST API under `/api/v1` offers the same operations to platforms without MCP.
- Deadlines with a default action close loops on their own.

The full contract is in [docs/contract.md](docs/contract.md). The product research behind it is in [docs/benchmark](docs/benchmark/README.md).

## Stack

TanStack Start, tRPC and TanStack Query, TanStack Form, TanStack Hotkeys, zod, Drizzle on Cloudflare D1, Better Auth (email codes only, no passwords), shadcn on ui-sdk (`ui-sdk-mira`), Ultracite (Oxlint + Oxfmt). It deploys to Cloudflare Workers with Alchemy, and a per-minute cron runs retries and deadlines. `apps/desktop` is an Electron window around the web app.

```
apps/web        TanStack Start app, MCP server at /mcp, REST under /api/v1, cron entry in src/server.ts
apps/desktop    Electron wrapper (dock badge, notifications, ⌘⇧O to show)
packages/api    tRPC routers and the inbox domain (filing, answers, deliveries, signing)
packages/db     Drizzle schema and migrations
packages/ui     shadcn components (ui-sdk base)
packages/infra  Alchemy stack: D1 database, Worker, cron
```

## Develop

```sh
pnpm install
pnpm dev:web                         # Alchemy dev: Worker + local D1 on http://localhost:3001
pnpm --filter @openloops/api test    # domain tests on an in-memory SQLite
pnpm exec ultracite check            # lint and format check
```

Alchemy needs a Cloudflare profile (`npx alchemy profile edit --add Cloudflare`, run from `packages/infra`). State lives in a dedicated `openloops-state` store on the account.

After a schema change: `pnpm db:generate`. Alchemy applies migrations on dev and deploy.

## Deploy

Every push to `main` deploys the `prod` stage through Cloudflare Workers Builds, connected to the `openloops-web-prod-…` Worker. Its deploy command is `cd packages/infra && CI=true CLOUDFLARE_API_TOKEN=$OPENLOOPS_CF_TOKEN pnpm exec alchemy deploy --stage prod --yes`, and its build variables are `NODE_ENV`, `NODE_VERSION`, `CLOUDFLARE_ACCOUNT_ID`, plus the secrets `BETTER_AUTH_SECRET` and `OPENLOOPS_CF_TOKEN` (the "openloops deploy" API token). To deploy by hand:

```sh
cd packages/infra && NODE_ENV=production npx alchemy deploy --stage prod --yes
```

The production `BETTER_AUTH_SECRET` also encrypts the reply secrets stored in D1. Keep it stable: rotating it logs everyone out and makes saved webhook secrets unreadable.

## Sign-in

There are no passwords. People enter their email, get a 6-digit code (valid 10 minutes, 5 tries) and are signed in; a first sign-in creates the account. Codes are sent with Cloudflare Email Sending from `codes@mail.alexandrejoly.me`; the sending subdomain is provisioned by the `prod` stage only. Under `alchemy dev`, emails are not sent: the dev log prints the subject (which contains the code) and the message lands in `packages/infra/.alchemy/local/email`.

## Desktop

```sh
pnpm --filter @openloops/desktop start   # asks for the server URL on first launch
pnpm --filter @openloops/desktop dist    # builds a .dmg
```

`OPENLOOPS_URL=http://localhost:3001` skips the prompt during development.
