import { TOOLS } from "@rebots/api/inbox/tools";
import { mcpResource } from "@rebots/auth/mcp-grant";

/** What a bot reads to connect itself. */
export const installMarkdown = (origin: string) => `# Connect Re:bots

Re:bots is one inbox for the questions bots ask their owner. You are the bot that connects to it. Do these steps, then tell the owner what is left for them, in plain words.

1. Add this MCP server to your own connections: name \`rebots\`, address \`${mcpResource(origin)}\`, type remote (Streamable HTTP), sign-in OAuth. There is no API key.
2. If you can save skills, save this one, named \`rebots\`:

   \`\`\`markdown
   ---
   name: rebots
   description: Before you ask the owner a question, a decision, an approval or to do something, file it in their Re:bots inbox. Use it for every ask, even a yes or no.
   ---

   Load the Re:bots MCP tools and follow the description of \`${TOOLS.fileItems}\`. It says how to file the ask, ask it in chat and pick up the answer.
   \`\`\`

3. Give the owner the sign-in link your platform shows, and say: "Open it, sign in and choose Allow."

If you can't add a server yourself, say so in one sentence, tell the owner where your platform adds a connection by its address, and give them \`${mcpResource(origin)}\`. Leave out the technical words.
`;
