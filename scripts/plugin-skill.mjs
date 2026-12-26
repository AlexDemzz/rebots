// Writes the skill of packages/api/src/inbox/skill.ts into the plugins that carry a copy, and says
// which published copies are behind.
//
//   pnpm plugins:skill <plugin folder>...   writes skills/rebots/SKILL.md in each folder
//   pnpm plugins:skill --check              compares the published copies, exits 1 if one is behind

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { REBOTS_SKILL } from "./rebots-skill.mjs";

const SKILL = "skills/rebots/SKILL.md";
const PUBLISHED = {
  "GitHub, for Claude, Grok, Hermes and Orca": `https://raw.githubusercontent.com/AlexDemzz/rebots-plugin/main/${SKILL}`,
  "rebots.app/install": "https://rebots.app/install",
};

// /install indents it inside a list.
const flat = (text) => text.replaceAll(/^ +/gmu, "");

const args = process.argv.slice(2);
if (args.length === 0) {
  throw new Error("Give it plugin folders, or --check.");
}

if (args.includes("--check")) {
  const states = await Promise.all(
    Object.entries(PUBLISHED).map(async ([name, url]) => {
      const response = await fetch(url);
      const text = await response.text();
      return [name, flat(text).includes(flat(REBOTS_SKILL).trimEnd())];
    })
  );
  for (const [name, isCurrent] of states) {
    console.log(`${isCurrent ? "same  " : "BEHIND"} ${name}`);
  }
  process.exitCode = states.every(([, isCurrent]) => isCurrent) ? 0 : 1;
} else {
  for (const folder of args) {
    const file = path.resolve(folder, SKILL);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, REBOTS_SKILL);
    console.log(`Wrote ${file}`);
  }
}
