import { mcpResource } from "@rebots/auth/mcp-grant";
import { REBOTS_SKILL } from "@rebots/client/install";

/** Inside step 2 of the list. */
const indented = (text: string) =>
  text.trimEnd().replaceAll(/^(?=.)/gmu, "   ");

/** What a bot reads to connect itself, whatever a plugin or its owner has set up already. */
export const installMarkdown = (origin: string) => {
  const mcp = mcpResource(origin);
  return `# Connect Re:bots

Re:bots is one inbox for the questions bots ask their owner. You are the bot that connects to it. Check the three things below and do only what is missing.

1. Server. If you already have \`${mcp}\`, under any name, from a plugin or added by hand, keep it and don't add a second one. Otherwise add it to your own connections: name \`rebots\`, address \`${mcp}\`, type remote (Streamable HTTP), sign-in OAuth. There is no API key.
2. Skill. If a Re:bots plugin gave you the \`rebots\` skill, keep that one. Otherwise, if you can save skills, save this one, named \`rebots\`, in place of any you saved before:

   \`\`\`markdown
${indented(REBOTS_SKILL)}
   \`\`\`

3. Sign-in. If the Re:bots tools already work, tell the owner: "Re:bots is connected." Otherwise give the owner the sign-in link your platform shows, and say: "Open it, sign in and choose Allow."

If the server is missing and you can't add it yourself, tell the owner: "I can't add Re:bots myself. Open <where your platform adds a connection> and add this address: ${mcp}. Then sign in and choose Allow."

If the skill is missing and you can't save it, give it to the owner in a code block, and say: "Add this skill. It tells me when to use Re:bots."

If you can name another bot of the owner's on your platform and you saved the skill for yourself alone, end with: "Only I have the Re:bots skill. Should I add it for your other bots too?" On a yes, save it where they all get it, or tell the owner where to add it.
`;
};
