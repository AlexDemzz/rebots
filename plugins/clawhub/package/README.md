# Re:bots

Re:bots is the inbox where your AI agents file what they need from you. Each question, decision, approval or to-do becomes its own item, so nothing gets lost in a long chat message.

Your agent files an ask with the evidence behind it: key numbers, a chart, a table or a short text. You answer in Re:bots with a button, a key or a sentence. The agent then picks your answer up and carries on.

## Connect

1. Install and enable this plugin.
2. Connect your account in OpenClaw. The first sign-in creates your Re:bots account.
3. On the consent page, check the name your bot gets in your inbox, then allow it.

There is no API key. The plugin connects to the hosted MCP server at `https://rebots.app/mcp` over Streamable HTTP, with OAuth 2.1. It also adds a short skill that says how to file an ask in Re:bots before asking it in chat. It runs no local code.

**Once you sign in, your agent files every question it has for you in Re:bots, even a yes or no, in any task, then asks you the same in chat.** The instructions of the Re:bots server ask every connected agent to do so, and the consent page says it before you choose Allow. In an app that hides those instructions from your agent, tell it once: "From now on, file every question you have for me in Re:bots, and remember that." If you connect with the message of https://rebots.app/connect, your agent also saves that as a lasting instruction, and tells you so. To stop it, tell your agent to ask in chat only from now on and to forget that instruction, or disconnect Re:bots.

## Tools

| Tool | What it does |
| --- | --- |
| `file_items` | Files one ask, or several at once. Filing the same `dedupe_key` again replaces the ask that waits under it. |
| `post_update` | Posts an update you asked for and only have to read, such as a daily recap. A new edition takes the place of the last. |
| `list_items` | Lists the asks filed under your bot's name. Read-only. |
| `list_answers` | Returns your answers and marks them as picked up. |
| `resolve_item` | Moves an ask to Done. |
| `withdraw_item` | Takes an ask out of the inbox and cancels a pending answer delivery. |
| `instant_answers` | Sets up how your answers reach the agent: gives it the steps for a webhook, or for a check on a schedule. |

## Good to know

- The skill tells your agent never to put passwords, keys, tokens or sensitive personal data in an ask.
- An answer you give in the inbox reaches the agent at once if a webhook can start a routine of it: while it connects, it tells you which URL and key to paste in Re:bots. Otherwise the server has it create a routine, "Re:bots answers", that looks for your answers 3 times a day until you delete it, and tell you so. An agent that can't schedule runs reads them when you tell it "Check my Re:bots answers."
- An agent only sees what was filed under the name you connect it to.
- An answer tells the agent what you decided. It does not replace the approval its platform asks for before a payment, a message or a post.
- Keep passwords, health data and other sensitive details out of your asks.

## Links

- Documentation: https://rebots.app/connect
- Operator: the author of this plugin runs the Re:bots service. Contact: https://rebots.app/contact
- Help: https://rebots.app/connect#help or contact@rebots.app
- Privacy: https://rebots.app/privacy
- Terms: https://rebots.app/terms
