import {
  ASK_DIRECTLY,
  GO_ON,
  HANDLE_EACH,
  IF_FILING_FAILS,
  PICKUP_ROUTINE,
  WHILE_ASKS_WAIT,
  WITHDRAW_FIRST,
  WRITE_BODY,
} from "./agent-rules";
import { TOOLS } from "./tools";

const KEEP_ROUTINE = `If you can schedule your own runs, keep one pickup routine ${WHILE_ASKS_WAIT}: ${PICKUP_ROUTINE} Delete it when \`${TOOLS.listAnswers}\` says that nothing waits.

`;

const skill = (routine: string) => `---
name: rebots
description: Before you ask the owner a question, a decision, an approval or to do something, file it in their Re:bots inbox. Use it for every ask, even a yes or no.
---

Re:bots is the owner's inbox for what you need from them. For each ask:

1. File it with \`${TOOLS.fileItems}\`, one item per ask. ${WRITE_BODY}
2. ${ASK_DIRECTLY}
3. ${GO_ON}
4. ${WITHDRAW_FIRST}

Answers given in the inbox come from \`${TOOLS.listAnswers}\`. Call it at the start of a run, and when a Re:bots result says that answers are ready: ${HANDLE_EACH}

${routine}${IF_FILING_FAILS}
`;

/**
 * Tells a bot to use Re:bots before it asks anything: some only see the names of their tools and
 * never open it on their own. It holds every step itself, because Claude's directory refuses a
 * skill that sends the bot to a server for its instructions (policy 2F).
 *
 * The published plugins carry this text: plugins/README.md says how to update them.
 */
export const REBOTS_SKILL = skill(KEEP_ROUTINE);

/** For a directory that refuses a skill that schedules runs. */
export const REBOTS_SKILL_WITHOUT_ROUTINE = skill("");
