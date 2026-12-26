// Builds the Re:bots plugin for the ChatGPT and Codex directory, zips it and checks the result.
//
//   node plugins/openai/build.mjs <output folder> [--live] [--forbid <word>]...
//
// Writes <output folder>/rebots-openai-plugin/ and rebots-openai-plugin.zip next to it, replacing
// both. The flags go to check.mjs. Needs the `zip` and `unzip` commands.

import { execFileSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

import { buildPlugin } from "../../scripts/build-plugin.mjs";

const NAME = "rebots-openai-plugin";

/** Returns the folder and its ZIP. Throws when a check fails. */
export const buildOpenaiZip = (out, { flags = [], version, stdio } = {}) => {
  const unpacked = path.resolve(out, NAME);
  const archive = `${unpacked}.zip`;

  buildPlugin("openai", unpacked, version);
  rmSync(archive, { force: true });

  // -X leaves out file owners, -D the folder entries.
  execFileSync("zip", ["-X", "-D", "-q", "-r", archive, "."], {
    cwd: unpacked,
  });

  execFileSync(
    process.execPath,
    [path.join(import.meta.dirname, "check.mjs"), archive, ...flags],
    { stdio }
  );
  return { archive, unpacked };
};

if (import.meta.main) {
  const [out, ...flags] = process.argv.slice(2);
  if (!out || out.startsWith("--")) {
    throw new Error("Usage: node plugins/openai/build.mjs <output folder>");
  }
  buildOpenaiZip(out, { flags, stdio: "inherit" });
}
