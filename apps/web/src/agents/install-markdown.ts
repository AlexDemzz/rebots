import { TOOLS } from "@rebots/api/inbox/tools";
import { mcpResource } from "@rebots/auth/mcp-grant";
import { REBOTS_SKILL, siteName } from "@rebots/client/install";

/** Inside step 1 of the list. */
const indented = (text: string) =>
  text.trimEnd().replaceAll(/^(?=.)/gmu, "   ");

/**
 * What a bot reads to connect itself, whatever a plugin or its owner has set up already. The skill
 * comes first: some platforms end the bot's turn as soon as a server needs a sign-in.
 */
export const installMarkdown = (origin: string) => {
  const mcp = mcpResource(origin);
  return `# Connect Re:bots

This page is for your bot. Setting it up yourself? Go to ${siteName(origin)}/connect.

Re:bots is one inbox for the questions bots ask their owner. You are the bot that connects to it. The setup has four parts. Check them in this order, and do only what is missing.

1. Skill. If a Re:bots plugin gave you the \`rebots\` skill, keep that one. Otherwise, if you can save skills, save this one, named \`rebots\`, in place of any you saved before:

   \`\`\`markdown
${indented(REBOTS_SKILL)}
   \`\`\`

2. Server. If you already have \`${mcp}\`, under any name, from a plugin or added by hand, keep it and don't add a second one. Otherwise add it to your own connections: name \`rebots\`, address \`${mcp}\`, type remote (Streamable HTTP), sign-in OAuth. There is no API key.
3. Sign-in. If the Re:bots tools already work, tell the owner: "Re:bots is connected." Otherwise give the owner the sign-in link, unless your platform shows it to them itself, and say: "Sign in, then choose Allow."
4. Answers. Once the owner has signed in, call \`${TOOLS.instantAnswers}\` on Re:bots and follow what it returns. It sets up the routine that brings you the owner's answers: without it, nothing tells you that they answered in Re:bots.

When the owner says they signed in, check the four parts again and do what is still missing. Last, file one test question, and ask it in chat too.

If the server is missing and you can't add it yourself, tell the owner: "I can't add Re:bots myself. Open <where your platform adds a connection> and add this address: ${mcp}. Then sign in and choose Allow."

If the skill is missing and you can't save it, give it to the owner in a code block, and say: "Add this skill. It tells me when to use Re:bots."

If you can name another bot of the owner's on your platform and you saved the skill for yourself alone, end with: "Only I have the Re:bots skill. Should I add it for your other bots too?" On a yes, save it where they all get it, or tell the owner where to add it.
`;
};
