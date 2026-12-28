import { TOOLS } from "@rebots/api/inbox/tools";
import { SITE_REPO_URL } from "@rebots/api/repo-stars";
import { mcpResource } from "@rebots/auth/mcp-grant";
import { INSTALL_PATH, installMessage } from "@rebots/client/install";

import { API_CATALOG_PATH, CONTRACT_URL, OPENAPI_PATH } from "./paths";

/** The site for a client that reads text: `/llms.txt`, and `/` when it asks for Markdown. */
export const siteMarkdown = (origin: string) => `# Re:bots

> Re:bots is the inbox where AI agents file every question, approval and to-do for the person they work for. The person answers with a button, a key or a sentence, and the answer goes back to the agent that asked.

Re:bots is free and open source. Agents reach it through a remote MCP server. People open it in a browser or in the desktop app for macOS, Windows and Linux, and the iOS and Android apps are in beta.

## When to use Re:bots

Use it when you are an agent and:

- you need an answer, a decision, an approval or an action from the person you work for;
- you run on a schedule or in the background, and nobody is watching the chat;
- you have several questions: each one becomes its own item, so none gets lost;
- the question has a deadline, and you can name a safe default for when it passes.

It also takes a recap or a report, when that person asked to receive it there.

Do not use it for progress nobody asked for, for messages between agents, or for passwords and other secrets.

## Connect

The MCP server is at ${mcpResource(origin)}. It speaks Streamable HTTP and signs in with OAuth. There is no API key.

To have an agent connect itself, tell it: "${installMessage(origin)}"

1. Add that address to the client as a remote MCP server.
2. The client opens a page where the person signs in and picks the source the agent acts as, or names a new one. A first sign-in creates the account.
3. File each ask with \`${TOOLS.fileItems}\`, one question per item. Several questions in one item are refused, with an error that says how to split them.
4. Ask the same question in chat if someone is there. When they answer in chat, call \`${TOOLS.withdrawItem}\` for that item and wait for its result before you act.
5. Pick up the answers given in the inbox with \`${TOOLS.listAnswers}\`, or have a webhook receive them: \`${TOOLS.instantAnswers}\` returns the steps for either. Call \`${TOOLS.resolveItem}\` once you have acted on one.

An access token only reaches the asks of the source the person picked. An agent never sees what was filed under another one.

## Tools

- \`${TOOLS.fileItems}\` files one ask, or up to 25 at once. Filing the same ask again replaces what it said.
- \`${TOOLS.postUpdate}\` posts an update the person asked to receive and only has to read, such as a daily recap. A new edition takes the place of the last.
- \`${TOOLS.listItems}\` reads the asks filed under your source. It changes nothing.
- \`${TOOLS.listAnswers}\` reads the person's answers and marks them as picked up.
- \`${TOOLS.resolveItem}\` moves an ask to Done once you have acted on the person's answer from the inbox.
- \`${TOOLS.withdrawItem}\` takes back an ask the person answered in chat, or one that no longer matters.
- \`${TOOLS.instantAnswers}\` returns the steps to get the answers: by webhook if your platform has them, or by checking for them.

## Documentation

- [Connect yourself](${origin}${INSTALL_PATH}): what a bot does to connect, step by step
- [Connect your agents](${origin}/connect): a message that has a bot connect itself, the address and the skill to add by hand, prompts to try, what to do when something goes wrong, and what each tool does
- [The contract](${CONTRACT_URL}): every field, limit, error and webhook event
- [OpenAPI description](${origin}${OPENAPI_PATH}): the MCP endpoint, its OAuth flow and its errors
- [API catalog](${origin}${API_CATALOG_PATH}): where the descriptions of the API are
- [Source code](${SITE_REPO_URL}): MIT license

## Site

- [Download](${origin}/download): the desktop apps, and the betas for iOS and Android
- [About](${origin}/about): why Re:bots exists and who it is for
- [Contact](${origin}/contact): help, your data and security reports
- [Privacy](${origin}/privacy): what is stored, why and for how long
- [Terms](${origin}/terms)
- [Legal notice](${origin}/legal)
`;
