# Plugins

Every plugin carries the address of the MCP server and one skill, the same text everywhere. Its source is `packages/api/src/inbox/skill.ts`: never edit a copy.

`pnpm plugins:skill --check` says which published copies are behind. ChatGPT's can't be read: compare the version it shows with the one in `openai/package/plugin.json`.

## Releasing a change of the skill

1. Merge it here. That puts it live on rebots.app, and in the phone apps with their next build.
2. Raise the version, one number for all:
   - `openai/package/plugin.json`
   - in `clawhub/package`: `package.json`, `openclaw.plugin.json` and `.claude-plugin/plugin.json`
   - in rebots-plugin: `plugin.json`, `orca-plugin.json` and `.claude-plugin/plugin.json`
3. Publish each one:

| Where | How |
| --- | --- |
| Claude, Grok, Hermes, Orca | In a clone of [rebots-plugin](https://github.com/AlexDemzz/rebots-plugin), work on a branch and run `pnpm plugins:skill <clone>` from here. Merge to `main` only to release, and never while Claude has a version in review: it reviews what lands there. Then push a tag `vX.Y.Z`, which Orca follows. |
| Hermes, on top | Point `sha`, `version` and `image` of `plugin-catalog/rebots.yaml` at the new commit, in a PR to hermes-agent. |
| ClawHub | `npx clawhub login` once, then `node plugins/clawhub/publish.mjs "<what changed>"` |
| ChatGPT and Codex | `node plugins/openai/build.mjs <output folder> --live`, then upload the ZIP by hand. OpenAI takes no new ZIP while one is in review. |

What the README of a plugin says about the agent's behavior has to stay true: it files every ask, doesn't mention Re:bots in chat, and keeps a daily pickup routine while an ask waits.
