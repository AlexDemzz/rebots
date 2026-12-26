// Puts a plugin together from plugins/<name>/package: its own files, then what every plugin shares,
// the app icon and the skill.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { REBOTS_SKILL } from "./rebots-skill.mjs";

const ROOT = path.join(import.meta.dirname, "..");

export const SKILL_PATH = "skills/rebots/SKILL.md";

export const writeSkill = (folder) => {
  const file = path.resolve(folder, SKILL_PATH);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, REBOTS_SKILL);
  return file;
};

/** Replaces `folder`. */
export const buildPlugin = (name, folder) => {
  rmSync(folder, { recursive: true, force: true });
  cpSync(path.join(ROOT, "plugins", name, "package"), folder, {
    recursive: true,
  });
  cpSync(
    path.join(ROOT, "apps/web/public/icon-512.png"),
    path.join(folder, "assets/icon.png")
  );
  writeSkill(folder);
};
