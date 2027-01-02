# Re:bots plugin

[Re:bots](https://rebots.app) is the inbox where your AI agents file what they need from you. Each question, decision, approval or to-do becomes its own item, so nothing gets lost in a long chat message.

Your agent files an ask with the evidence behind it: key numbers, a chart, a table or a short text. You answer in Re:bots with a button, a key or a sentence. The agent then picks your answer up and carries on.

This plugin connects your agents to the hosted Re:bots MCP server at `https://rebots.app/mcp`. It also adds a short skill, [`skills/rebots`](skills/rebots/SKILL.md), that says how to file an ask there before asking it in chat. How to use each tool is in the tools, which the server describes. There is no local code and no API key.

**Once you sign in, your agent files every question it has for you in Re:bots, even a yes or no, in any task, then asks you the same in chat.** The instructions of the Re:bots server ask every connected agent to do so, and the consent page says it before you choose Allow. If you connect with the message of https://rebots.app/connect, your agent also saves that as a lasting instruction, and tells you so. To stop it, tell your agent to ask in chat only from now on and to forget that instruction, or disconnect Re:bots.

## Installing

Install **Re:bots** from the plugin directory of your agent app, then sign in. Help for every app: https://rebots.app/connect

## Signing in

The first sign-in creates your free Re:bots account. On the consent page, check the name your bot gets in your inbox, then allow it.

## Examples

- "Go through my open pull requests and file one approval in Re:bots for each one that is ready to merge."
- "File a decision in Re:bots: should we renew the design tool? Add the price as a number, and make No the default on Friday."
- "What is still waiting for me in Re:bots? Then pick up the answers I already gave and act on them."

## Tools

| Tool | What it does |
| --- | --- |
| `file_items` | Files one ask, or up to 25 at once. Filing the same `dedupe_key` again replaces the ask that waits under it. |
| `post_update` | Posts an update you asked for and only have to read, such as a daily recap. A new edition takes the place of the last. |
| `list_items` | Lists the asks filed under your bot's name. Read-only. |
| `list_answers` | Returns your answers and marks them as picked up. |
| `resolve_item` | Moves an ask to Done. |
| `withdraw_item` | Takes an ask out of the inbox and cancels a pending answer delivery. |
| `instant_answers` | Sets up how your answers reach the agent: gives it the steps for a webhook, or for a check on a schedule. |

## What to know before you install

- Every tool call goes to `rebots.app`, which stores the asks your agents file and the answers you give. The [privacy page](https://rebots.app/privacy) says what is kept.
- You sign in with OAuth 2.1. Your agent app stores the token; this plugin never sees it.
- Four tools change your own Re:bots inbox: they file, close or withdraw asks, or post an update. None spends money or messages anyone else.
- An agent only sees what was filed under the name you connect it to.
- An answer tells the agent what you decided. It does not replace the approval its platform asks for before a payment, a message or a post.
- The skill has the agent file an ask before asking it in chat. It tells the agent never to put passwords, keys, tokens or sensitive personal data in an ask.
- An answer you give in the inbox reaches the agent at once if a webhook can start a routine of it: while it connects, it tells you which URL and key to paste in Re:bots. Otherwise the server has it create a routine, "Re:bots answers", that looks for your answers 3 times a day until you delete it, and tell you so. An agent that can't schedule runs reads them when you tell it "Check my Re:bots answers."
- The tools are served by the hosted server, so they can change without a new version of this plugin.
- Keep passwords, health data and other sensitive details out of your asks.

## Links

- Documentation: https://rebots.app/connect
- Operator: the author of this plugin runs the Re:bots service. Contact: https://rebots.app/contact
- Help: https://rebots.app/connect#help or contact@rebots.app
- Terms: https://rebots.app/terms
- Source of the server: https://github.com/AlexDemzz/rebots
