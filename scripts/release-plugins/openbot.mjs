// The bots of an OpenBot app on this machine. OpenBot keeps its own revisions of a skill, so the
// update goes the way any owner's does: a message that sends a bot to rebots.app/install.

import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { REBOTS_SKILL } from "../rebots-skill.mjs";
import { run } from "./run.mjs";

const COPY = ".agents/skills/rebots/SKILL.md";

const MESSAGE = `From the owner, sent by the Re:bots release script. The Re:bots skill has a new version. Read https://rebots.app/install and save its skill as a new revision of the \`rebots\` skill you have, then install that revision on every bot that has the skill now, yourself included. Leave everything else as it is: connections, routines and instructions. Answer in your chat with the owner, with the number of bots that have the new text.`;

export const inspectOpenbot = ({ config }) => {
  if (!config) {
    return { state: "skipped", summary: "no OpenBot in the settings file" };
  }
  const copies = readdirSync(config.agents)
    .map((agent) => path.join(config.agents, agent, COPY))
    .filter((file) => existsSync(file));
  const behind = copies.filter(
    (file) => readFileSync(file, "utf-8").trim() !== REBOTS_SKILL.trim()
  );
  return behind.length === 0
    ? { state: "current", summary: `${copies.length} bots have the skill` }
    : {
        state: "change",
        summary: `${behind.length} of ${copies.length} bots have an older skill: message ${config.agent}`,
      };
};

/** The key makes a second run of the same release deliver no second message. */
export const releaseOpenbot = async ({ config }) => {
  const hash = createHash("sha256").update(REBOTS_SKILL).digest("hex");
  const output = await run(config.cli, [
    "run",
    config.agent,
    MESSAGE,
    "--id",
    `rebots-skill-${hash.slice(0, 12)}`,
  ]);
  return `${output.trim()} (the bot does the rest: run this again later to check)`;
};
