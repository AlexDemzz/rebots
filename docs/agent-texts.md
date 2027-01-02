# Texts bots read

They are `agent-rules.ts`, `mcp.ts` and `skill.ts` in `packages/api/src/inbox`, and `/install` (`apps/web/src/agents/install-markdown.ts`).

1. Add a rule when a run shows the harm and another shows the words fix it: 10 runs per wording, twice, with Haiku, and an example taken from another subject than the test's.
2. Ask for a routine in a tool description or in steps the owner asked for. In any other result, Haiku takes it for an injection.
3. In `post_update`, what belongs in `file_items` comes first.
4. `file_items`, `body` and the block types keep their names: saved skills name the first, and phone builds already out draw nothing for an unknown block.
5. Count the tokens of anything on a schedule: an empty OpenBot run costs 170,000 to 350,000.
6. The skill says how to file an ask. "Before you ask anything, in any task" stays out of it: plugin directories want a skill that is narrow. Keep "before you ask it in chat" at the end of its description: without it, Haiku filed 33 to 36 of 40 asks, and 79 of 80 with it. The rule is in `AGENT_RULES` and, for Grok Bot, which shows a bot neither those instructions nor the tool descriptions, in what the owner says in `FINISH_MESSAGE` and the bot remembers. Test both: with the server's instructions, and without them in a new chat.
7. `/install` has a bot write only what is its own. On Grok Bot, saved skills are one library for all of the owner's bots: "in place of any you saved before" made a bot overwrite the skill of the others. Test a change of that page with such a library too, one that already holds a `rebots` skill.

Settled, closed to new proposals: a skill for one platform, a prompt to paste that tells a bot how to behave beyond `FINISH_MESSAGE`, a bot picker or steps per brand, a webhook setup page, a link that fills in the webhook, a skills index or `npx skills`, a routine created at each ask, `ask_owner` as a name.
