@AGENTS.md

# OpenLoops

- The inbox has no code for any particular agent platform. Platforms are sources configured in the UI; the bot-facing contract is docs/contract.md. Keep it that way: a feature that only works for OpenBot or Grok Bot belongs on the platform side.
- Domain logic lives in packages/api/src/inbox and takes an `InboxRuntime` (db, clock, fetch, waitUntil), so tests run it on in-memory SQLite (`pnpm --filter @openloops/api test`).
- packages/ui is vendored shadcn registry code (style ui-sdk-rhea). Add components with `npx shadcn@latest add <name>` from packages/ui; the `line` placement of CodeBlockActions in code-block.tsx is local.
- UI copy is English.
