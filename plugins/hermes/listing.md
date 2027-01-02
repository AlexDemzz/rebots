## What does this PR do?

Adds one community entry, `plugin-catalog/rebots.yaml`, for [Re:bots](https://rebots.app): one inbox for everything your agents are waiting on. Agents file questions, decisions, approvals and to-dos as separate items. The user answers in Re:bots, and the agent picks the answer up.

The plugin is an Agent Plugins v1 package (`plugin.json` + `mcp.json` + `skills/rebots`), with no code. It uses two Hermes surfaces: a Streamable HTTP MCP server at `https://rebots.app/mcp`, with OAuth sign-in, and one skill of a few lines that says how to file an ask before asking it in chat.

- Repository: https://github.com/AlexDemzz/rebots-plugin (MIT), pinned at `$SHA`, also tagged `v$VERSION`.
- Submitted by the owner (rule 5): I own the plugin repository and make Re:bots.
- No self-updater (rule 3): the repository holds no code. It also contains the manifests of other agent apps (`orca-plugin.json`, `.claude-plugin/`, `.mcp.json`), which Hermes does not read.
- Capabilities (rule 6): no native tools, hooks, middleware or environment variables.

## Disclosures (rule 13)

- Every tool call goes to `rebots.app`, which stores the asks agents file and the answers the user gives. Privacy page: https://rebots.app/privacy
- **Every question.** The server's instructions ask the connected agent to file every question it has for the user in Re:bots, even a yes or no, then ask the same in chat. The consent page says so before the user chooses Allow. A user who connects with the message of https://rebots.app/connect also has the agent save it as a lasting instruction, and the agent says so.
- **The skill** is a few lines. It has the agent file an ask before asking it in chat. It tells the agent never to put passwords, keys, tokens or sensitive personal data in an ask, and to ask in chat only when the user says to stop. It asks for no cron job.
- **Answers.** One given in the inbox reaches the agent at once if the user sets up a webhook. Otherwise, while it connects or when the user asks for it, the server's `instant_answers` tool has the agent create one cron job that looks for answers 3 times a day, and tell the user. Nothing ends that job but the user or the agent deleting it.
- **Operator:** Re:bots is a hosted service run by the author of this plugin. Contact: https://rebots.app/contact
- The server has seven tools. `file_items`, `post_update`, `resolve_item` and `withdraw_item` change the signed-in user's own Re:bots inbox. `list_answers` marks answers as picked up. `list_items` is read-only, and `instant_answers` keeps whether the agent's platform has webhooks. None spends money or messages anyone else.
- **Trust:** the package leaves the server at the default trust, so Hermes does not ask before each call. This is deliberate: `untrusted` fails closed in cron and unattended runs, which is when an agent most needs to file an ask. If you prefer `untrusted` for this listing, I will change it.
- An answer from Re:bots does not replace a Hermes approval.
- Hermes stores the OAuth token. The package holds no key, runs no process and has no telemetry.
- The tool set is served by the remote server at runtime and is not covered by the pinned sha.

## Since the first submission

The pin moved from 1.0.0 to $VERSION: it adds the skill and says what it does. The range is https://github.com/AlexDemzz/rebots-plugin/compare/v1.0.0...v$VERSION

## Related Issue

None.

## Type of Change

- [x] ✨ New feature (non-breaking change that adds functionality): one new catalog entry

## Changes Made

- `plugin-catalog/rebots.yaml` (new)

## How to Test

1. `git clone https://github.com/AlexDemzz/rebots-plugin && git -C rebots-plugin checkout $SHA`
2. `hermes plugins validate rebots-plugin --install-deps`
3. `hermes plugins install rebots --enable`, then `hermes mcp login rebots`

What I ran, on Linux with Hermes from `main`:

- `scripts/validate_plugin_catalog.py plugin-catalog/` passes.
- `hermes plugins validate --install-deps` on the public repository at the pinned commit passes, and the security scan says safe.
- In an isolated `HERMES_HOME`, `hermes plugins install AlexDemzz/rebots-plugin --enable` installed and enabled 1.2.0, with its skill in place. Later versions were not installed again. With 1.0.0, `hermes mcp login rebots` reached the Re:bots sign-in page; the server entry has not changed since.

Not run: a completed sign-in, an authenticated tool call from Hermes, and an install by catalog name.

## Checklist

- [x] I've read the Contributing Guide's catalog section and the admission rules
- [x] My commit message follows Conventional Commits
- [x] I searched for existing PRs: none for Re:bots
- [x] The PR contains only the one entry

🤖 Generated with [Claude Code](https://claude.com/claude-code)
