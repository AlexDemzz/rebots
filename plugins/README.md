# Plugins

Every plugin carries the address of the MCP server and one skill, the same text everywhere. Its source is `packages/api/src/inbox/skill.ts`: never edit a copy.

`pnpm plugins:skill --check` says which published copies are behind. ChatGPT's can't be read: compare the version it shows with the one in `openai/package/plugin.json`.

## Releasing a change of the skill

1. In the same change, raise the version, one number for all, in `openai/package/plugin.json` (with its `release_notes`) and in `clawhub/package`: `package.json`, `openclaw.plugin.json` and `.claude-plugin/plugin.json`.
2. Merge it here. That puts the skill live on rebots.app, and in the phone apps with their next build.
3. Publish each one:

| Where | How |
| --- | --- |
| Claude, Grok, Hermes, Orca | In a clone of [rebots-plugin](https://github.com/AlexDemzz/rebots-plugin), work on a branch, run `pnpm plugins:skill <clone>` from here and raise the version in `plugin.json`, `orca-plugin.json` and `.claude-plugin/plugin.json`. Commit with the GitHub noreply address its history uses. Merge to `main` only to release, and never while Claude has a version in review: it reviews what lands there. Then push a tag `vX.Y.Z`, which Orca follows. |
| Hermes, on top | Point `sha`, `version` and `image` of `plugin-catalog/rebots.yaml` at the new commit, and keep its `description` true, in a PR to hermes-agent. |
| ClawHub | `npx clawhub login` once, then `node plugins/clawhub/publish.mjs --publish "<what changed>"`. With no argument, it is a dry run. |
| ChatGPT and Codex | `node plugins/openai/build.mjs <output folder> --live`, then upload the ZIP by hand. OpenAI takes no new ZIP while one is in review. |

What the README or the listing of a plugin says about the agent's behavior has to stay true: it files every ask, doesn't mention Re:bots in chat, and keeps a daily pickup routine while an ask waits, unless its answers go to a webhook.
