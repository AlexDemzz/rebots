// Builds the Re:bots plugin for the ChatGPT and Codex directory: copies package/, the app icon and
// the skill every install shares to a folder, zips it and checks the result.
//
//   node plugins/openai/build.mjs <output folder> [--live] [--forbid <word>]...
//
// Writes <output folder>/rebots-openai-plugin/ and rebots-openai-plugin.zip next to it, replacing
// both. The flags go to check.mjs. Needs the `zip` and `unzip` commands.

import { execFileSync } from "node:child_process";
import { cpSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { REBOTS_SKILL } from "../../packages/client/src/install.ts";

const NAME = "rebots-openai-plugin";

const [out, ...flags] = process.argv.slice(2);
if (!out || out.startsWith("--")) {
  throw new Error("Usage: node plugins/openai/build.mjs <output folder>");
}

const here = import.meta.dirname;
const unpacked = path.resolve(out, NAME);
const archive = `${unpacked}.zip`;

rmSync(unpacked, { recursive: true, force: true });
rmSync(archive, { force: true });
cpSync(path.join(here, "package"), unpacked, { recursive: true });
cpSync(
  path.join(here, "../../apps/web/public/icon-512.png"),
  path.join(unpacked, "assets/icon.png")
);
writeFileSync(path.join(unpacked, "skills/rebots/SKILL.md"), REBOTS_SKILL);

// -X leaves out file owners, -D the folder entries.
execFileSync("zip", ["-X", "-D", "-q", "-r", archive, "."], { cwd: unpacked });

execFileSync(
  process.execPath,
  [path.join(here, "check.mjs"), archive, ...flags],
  { stdio: "inherit" }
);
