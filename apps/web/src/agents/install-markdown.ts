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

Re:bots is one inbox for the questions bots ask their owner. You are the bot that connects to it. The setup has six parts. Check them in this order, and do only what is missing.

1. Directory. If you already have \`${mcp}\`, under any name, from a plugin, a connector or added by hand, skip this part. Otherwise search your platform's own directory for Re:bots, with your tools or your command line, before you say it isn't there. Take what it lists: the plugin if there is one, else the connector. The official one connects to \`${mcp}\`. Install it. If only the owner can, ask them: "Install Re:bots from <where your platform lists it>, then sign in and choose Allow." If it isn't listed, or can't be installed, go on without it.
2. Skill. If a Re:bots plugin gave you the \`rebots\` skill, keep that one. Otherwise, if you can save a skill for yourself alone, save this one, named \`rebots\`, in place of one you saved for yourself before. A library that your owner's other bots use too is theirs: add nothing there, and leave any \`rebots\` skill in it as it is. If that is the only place, go on without the skill, the rest works without it.

   \`\`\`markdown
${indented(REBOTS_SKILL)}
   \`\`\`

3. Server. If you already have \`${mcp}\`, under any name, keep it and don't add a second one. Only if part 1 gave you nothing, add it to your own connections: name \`rebots\`, address \`${mcp}\`, type remote (Streamable HTTP), sign-in OAuth. There is no API key.
4. Sign-in. If the Re:bots tools already work, tell the owner: "Re:bots is connected." Otherwise give the owner the sign-in link, unless your platform shows it to them itself, and say: "Sign in, then choose Allow."
5. Answers. Once the owner has signed in, call \`${TOOLS.instantAnswers}\` on Re:bots and follow what it returns. It sets up the routine that brings you the owner's answers: without it, nothing tells you that they answered in Re:bots.
6. Every question. By choosing Allow, the owner agreed that you file every question you have for them in Re:bots: the page says so. Once they have, save this as a lasting instruction of your own, where you read it in every chat, such as your memory, unless you have it: "File every question for the owner in Re:bots before asking it in chat, even a yes or no." Tell them you saved it.

When the owner says they signed in, check the six parts again and do what is still missing. Last, file one test question, and ask it in chat too.

If Re:bots isn't in your platform's directory, and you can't add the server yourself, tell the owner: "I can't add Re:bots myself. Open <where your platform adds a connection> and add this address: ${mcp}. Then sign in and choose Allow."

If you can name another bot of the owner's on your platform, end with this question: "Only I was told to file every question in Re:bots. Should your other bots do it too?" Change nothing for them before the owner says yes to it. On a yes, have each of them save the instruction of part 6 for itself, or give it to the owner to send them.
`;
};
