// Writes the skill of packages/api/src/inbox/skill.ts into a plugin that carries a copy, and says
// which published copies are behind.
//
//   pnpm plugins:skill <plugin folder>...   writes skills/rebots/SKILL.md in each folder
//   pnpm plugins:skill --check              compares the published copies, exits 1 unless all are the same

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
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

const check = async () => {
  const names = Object.keys(PUBLISHED);
  const texts = await Promise.allSettled(
    names.map((name) => PUBLISHED[name]())
  );
  const states = texts.map(({ status, value }) => {
    if (status === "rejected") {
      return "UNREAD";
    }
    return flat(value).includes(flat(REBOTS_SKILL).trimEnd())
      ? "same"
      : "BEHIND";
  });
  for (const [index, state] of states.entries()) {
    console.log(state.padEnd(6), names[index]);
  }
  console.log("       ChatGPT can't be read: see the version it shows.");
  process.exitCode = states.every((state) => state === "same") ? 0 : 1;
};

const isPlugin = (folder) =>
  existsSync(path.join(folder, ".claude-plugin/plugin.json"));

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === "--check") {
  await check();
} else {
  if (args.length === 0 || !args.every(isPlugin)) {
    throw new Error("Pass the folder of a plugin, or --check.");
  }
  for (const folder of args) {
    console.log(`Wrote ${writeSkill(folder)}`);
  }
}
