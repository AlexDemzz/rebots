// Writes the skill of packages/api/src/inbox/skill.ts into a plugin that carries a copy, and says
// which published copies are behind.
//
//   pnpm plugins:skill <plugin folder>...   writes skills/rebots/SKILL.md in each folder
//   pnpm plugins:skill --check              compares the published copies, exits 1 if one is behind

import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { SKILL_PATH, writeSkill } from "./build-plugin.mjs";
import { CLAWHUB, CLAWHUB_PACKAGE } from "./clawhub.mjs";
import { REBOTS_SKILL } from "./rebots-skill.mjs";

const run = promisify(execFile);

const fetchText = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}`);
  }
  return response.text();
};

// What ChatGPT serves can't be read. Its ZIP is always built from the source.
const PUBLISHED = {
  "GitHub, for Claude, Grok, Hermes and Orca": () =>
    fetchText(
      `https://raw.githubusercontent.com/AlexDemzz/rebots-plugin/main/${SKILL_PATH}`
    ),
  ClawHub: async () => {
    const { stdout } = await run("npx", [
      "--yes",
      CLAWHUB,
      "package",
      "inspect",
      CLAWHUB_PACKAGE,
      `--file=${SKILL_PATH}`,
    ]);
    return stdout;
  },
  "rebots.app/install": () => fetchText("https://rebots.app/install"),
};

// /install indents it inside a list.
const flat = (text) => text.replaceAll(/^ +/gmu, "");

const args = process.argv.slice(2);
if (args.length === 0) {
  throw new Error("Give it plugin folders, or --check.");
}

if (args.includes("--check")) {
  const states = await Promise.all(
    Object.entries(PUBLISHED).map(async ([name, read]) => {
      const text = await read();
      return [name, flat(text).includes(flat(REBOTS_SKILL).trimEnd())];
    })
  );
  for (const [name, isCurrent] of states) {
    console.log(`${isCurrent ? "same  " : "BEHIND"} ${name}`);
  }
  process.exitCode = states.every(([, isCurrent]) => isCurrent) ? 0 : 1;
} else {
  for (const folder of args) {
    console.log(`Wrote ${writeSkill(folder)}`);
  }
}
