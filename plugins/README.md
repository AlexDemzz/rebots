# Plugins

Every plugin carries the address of the MCP server and one skill, the same text everywhere but in Claude's edition. Everything published is built from this folder: never edit a copy, nor [rebots-plugin](https://github.com/AlexDemzz/rebots-plugin), which a release replaces whole.

- `<edition>/package` holds an edition's own files. `scripts/build-plugin.mjs` adds the icon, the version and the skill of `packages/api/src/inbox/skill.ts`.
- `hermes/` holds the catalog entry and the text of its pull request.

## Releasing

1. Merge the change of the skill or of a package, and wait for the deploy. That puts the skill live on rebots.app, and in the phone apps with their next build. For ChatGPT, also bring `release_notes` in `openai/package/plugin.json` up to date.
2. See the plan and every diff. This changes nothing:

   ```sh
   pnpm plugins:release patch
   ```

3. Release. `--changes` is public:

   ```sh
   pnpm plugins:release patch --execute --changes "<what changed>"
   ```

`patch` can be `minor`, `major` or a version. Without one, the release takes the number the manifests have, which also finishes a release that stopped halfway: places that are up to date are left alone. `--only=clawhub,openai` and `--skip=openbot` choose the places.

| Place | Reaches | What a release does |
| --- | --- | --- |
| `github` | Grok, Cursor, Orca, and any site that reads the repository | Pushes `main` of rebots-plugin with a tag `vX.Y.Z`, which Orca follows |
| `hermes` | Hermes Agent, which pins the tag of `github` | Moves the open pull request of the listing. Once it is merged, opens a new one per version. Held when people wrote on it or closed the last one, until `--hermes-comments-read` |
| `clawhub` | OpenClaw | Publishes `@rebots/rebots`. Needs `npx clawhub login` once |
| `claude` | Claude's directory | Pushes the branch `claude-directory` of rebots-plugin, only with `--start-claude-review` |
| `openai` | ChatGPT and Codex | Builds and checks the ZIP. Uploading it stays by hand: OpenAI takes none while one is in review |
| `openbot` | The bots of an OpenBot on this machine | Asks one bot to save the skill of rebots.app/install for all of them |

OpenBot's own catalog and the MCP registries list the server without a skill or a version of ours: a release changes nothing there.

`pnpm plugins:skill --check` only says which published copies of the skill are behind.

### Claude's edition

Its skill leaves out the paragraph on the pickup routine, and it has no manifest of another platform. The branch is never merged into `main` and never tagged: Orca follows every tag. A push there starts a review and ends the appeal of a refused version, hence the flag.

### Settings of a machine

`~/.config/rebots/plugins-release.json`, all optional:

```json
{
  "claudeTracks": "claude-directory",
  "forbiddenNames": ["<a name that must stay private>"],
  "zipFolder": "~/Shared",
  "openbot": {
    "agents": "~/OpenBot/Agents",
    "cli": "<path of openbot-cli>",
    "agent": "<id of the bot that installs skills>"
  }
}
```

`claudeTracks` is the branch that Claude's portal follows. Until it says `claude-directory`, `github` and `hermes` are held back, because a push to `main` could start a review at Claude. A release stops when one of `forbiddenNames`, or the publisher's name, is in a text it would publish, `--changes` included.

## Keep it true

What the README or the listing of a plugin says about the agent's behavior has to stay true: it files every ask, and keeps a daily pickup routine while an ask waits, unless its answers go to a webhook. A release doesn't check that. The texts are in `github/package`, `claude/package`, `clawhub/package`, `openai/package/plugin.json` and `hermes/`.
