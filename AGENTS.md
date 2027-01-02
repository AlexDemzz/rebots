<!-- intent-skills:start -->

## Skill Loading

Use the repository’s installed Intent. If it is unavailable, report the missing dependency instead of downloading a replacement. Before editing files for a substantial task:

- Run `pnpm exec intent list` from the workspace root to see available local skills.
- If a listed skill matches the task, run `pnpm exec intent load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, run the skill check from the workspace root and prefer the local skill for the package being changed.
- Multiple matches: prefer the most specific local skill for the package or concern you are changing; load additional skills only when the task spans multiple packages or concerns.

<!-- intent-skills:end -->

# Re:bots

- The inbox has no code for any particular agent platform. Platforms are sources configured in the UI; the bot-facing contract is docs/contract.md. Keep it that way: a feature that only works for OpenBot or Grok Bot belongs on the platform side. Two exceptions, which nothing else may depend on: the logo an owner picks for a source (`SOURCE_LOGOS`), a picture and the name the source takes; and what a new bot looks like on the consent page (`apps/web/src/components/connect/recognize-bot.ts`), from the address it signs in from or its name. Every bot connects the same way: one message that sends it to `/install`, which prefers what the bot's own platform lists (the plugin, else the connector) to our address and names no platform, then one that has it finish and ask a test question (packages/client/src/install.ts). Added by hand, it gets the address and the same last message. The skill is `REBOTS_SKILL` in packages/api/src/inbox/skill.ts: `/install` and the plugins carry it. One skill serves every platform, Claude included: never propose one for a single platform. It only says how to file an ask, and stays that short. When to file, which is always, is in the server's own texts (agent-rules.ts, mcp.ts) and, for a platform that hides them, in the message the owner sends (`FINISH_MESSAGE`). A change of the skill has to be published with the plugins that carry a copy (plugins/README.md). How answers get back is settled while a bot connects: `/install` has it call `instant_answers`, for a webhook or a check on a schedule. Our copy never repeats another product's menus, plans or prices: they change without us.
- Changing a text bots read (agent-rules.ts, mcp.ts, skill.ts, `/install`): read docs/agent-texts.md first.
- Domain logic lives in packages/api/src/inbox and takes an `InboxRuntime` (db, clock, fetch, waitUntil, rate limits), so tests run it on in-memory SQLite (`pnpm --filter @rebots/api test`).
- **Every piece of UI starts from a shadcn component.** Look in packages/ui/src/components first, then add the missing one with `npx shadcn@latest add <name>` from packages/ui (answer no when it offers to overwrite a file). A new look is a new `variant` or `size` in that component's file; the call site only passes layout classes.
- packages/ui is vendored shadcn registry code (style ui-sdk-rhea) with local variants. Keep these when you update a component from the registry: the raised app variants (shadcn's `outline` is our `secondary`: rename it in what you add), the `brand*`, `ink` and `ghost-muted` variants, the inline `link`, the `xl` sizes and the `aria-disabled` look in button.tsx, the `tile` variant, its corners and the `xs` size in avatar.tsx, the `tile` size in toggle.tsx, the maximum height and scroll in dialog.tsx and alert-dialog.tsx, the title's room for the close button and its missing focus ring in dialog.tsx, the unchecked border in radio-group.tsx, `variant` on FieldLabel in field.tsx, the button tint in kbd.tsx, `variant` in button-group.tsx and card.tsx, the pill at the top, one at a time, in toast.tsx (`createToaster` too), the look of what lies on a page (`bg-card`, `rounded-4xl`, a `border` on fields only) in input.tsx, textarea.tsx, select.tsx, input-group.tsx, input-otp.tsx, field.tsx, toggle.tsx, code-block.tsx and card.tsx, the `palette` variant in dialog.tsx, the `4xl` rows of a palette in command.tsx, the `background` tone of dialog.tsx, alert-dialog.tsx, command.tsx and of a sidebar.tsx page with a `page-bar`, the `page` tone of every other sidebar.tsx page, `brand` in dropdown-menu.tsx, `muted` (on the group's label too), the `inset` group, where badges and actions stand, `hideOnHover`, the `ghost-muted` trigger and the exported `sidebarMenuButtonVariants` in sidebar.tsx, the `outline` variant, the `message` content, the `line` placement of CodeBlockActions and the toast of a failed copy in code-block.tsx, the sheet's radius, the tones and the tighter padding in sidebar.tsx, `tone` in avatar.tsx, `bare` and the hairline in resizable.tsx, the side padding, the gaps, the icon's corners, the title's `size` and the `trim-text` of both texts in empty.tsx, and the `ul` and the `card` and `muted` variants of ItemGroup, the `card` variant of Item, the `squircle-4xl` corners of these and the text that wraps instead of being cut in item.tsx. item-inset-separator.tsx comes from the owner's registry, https://alexandrejoly.me/r/item-inset-separator.json. ballot.tsx and toolbar.tsx are our own, not from the registry.
- apps/mobile has no shadcn: its UI starts from the system's own component (native tabs, header, menus, sheets), then HeroUI Native, wrapped in src/components/ui.
- UI copy is English.
- A UI change in the app (sidebar, inbox, item) is done once its copy on the home page, `apps/web/src/components/landing/preview`, shows it too.
- Before you build or change any UI, app or marketing, read DESIGN.md: which visual rules apply where, and why.
- Until the public launch, finished work goes to `main` without asking; check the deploy, then report. A push to `main` puts rebots.app live. Store builds, desktop tags and plugin releases need a request that names them.
- Until the public launch, keep one path: what a change replaces goes, fallbacks and shims included. Exception: what phone builds already out read from the API.
- The dev server on port 3001 often runs on the production database (`pnpm dev:web:prod-db`): only read there. To answer, snooze or dismiss, use a throwaway database.
- The owner's bots and accounts stay as any new user has them. When Re:bots fails with them, fix the product, and test on throwaway accounts.
- Before a store submission or its images, a directory review, a security fix, or a run of the phone, desktop, usage or cold-install test rigs: read `~/dotfiles/agents/personal/rebots.md`. This repo is public, issues included, so what that file holds stays there.
- A version waiting at Apple goes live by itself once approved: leave it alone and put the fix in the next one. Check for one before a phone UI change ships.
- After a dependency override changes, run `gh workflow run desktop.yml --ref <branch>`.
- Usage statistics that store an identifier start with the person's yes, which France requires; the desktop app never asks for it. Ask only when a decision needs data the server can't count, in a centred `Dialog` over the loaded inbox, after sign-in.

<!-- BEGIN:ultracite-agent-rules -->

# Ultracite

This project lints and formats its code with Ultracite, which runs Oxlint + Oxfmt. The linter enforces the rules, so they aren't listed here. Run it and fix what it reports.

## Commands

- `pnpm exec ultracite fix` formats the code and applies the fixes the linter can make itself.
- `pnpm exec ultracite check` reports what's left and changes nothing.
- `pnpm exec ultracite doctor` checks the setup when a command won't run.

`fix` and `check` take file paths, such as `pnpm exec ultracite fix src/app.ts`. Use these commands instead of calling the linter or formatter directly, so the project's config applies.

## After you edit code

1. Run `fix` on the files you changed. Don't format by hand or with another tool.
2. Change the code to resolve whatever it still reports.
3. Run `check` on those files before you call the work done.

Leave problems in code you didn't touch, and say that you saw them.

## Fixing what it reports

- Fix the code, not the report. Write it the way the rule asks. Rewording a comment, renaming something or splitting a string until the rule stops matching isn't a fix.
- Don't add a disable comment, change the lint config, or use `any` or a type assertion to get past a rule, unless you're asked to.
- When a rule reports a bug, such as a promise nobody awaits, fix the behavior instead of hiding it.
- If a fix would change what the code does and that may not be wanted, stop and ask. Adding a hook dependency changes when an effect runs, making a lazy `import()` static changes when a module loads, and hoisting a regex with the `g` flag shares its position between calls.
- If the usual fix doesn't fit, leave the code and say why: a TODO that's still true, a long function that reads clearly from top to bottom, an order the code depends on.
- Make a clickable `<div>` a `<button>` or a link. Don't give the `<div>` a `role` and a key handler.
- Break an import cycle by moving the shared code into a module both sides import.

Configuration, presets and upgrades are covered by the `ultracite` skill, if you have it, and by https://www.ultracite.ai/llms.txt.

<!-- END:ultracite-agent-rules -->
