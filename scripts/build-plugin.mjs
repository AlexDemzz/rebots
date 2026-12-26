// Puts a plugin together from plugins/<edition>/package: its own files, then what every plugin
// shares: the app icon, the skill and one version number.

import {
  cpSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { REBOTS_SKILL, REBOTS_SKILL_WITHOUT_ROUTINE } from "./rebots-skill.mjs";

export const ROOT = path.join(import.meta.dirname, "..");

export const SKILL_PATH = "skills/rebots/SKILL.md";

const EDITIONS = {
  openai: {
    manifests: ["plugin.json"],
    icons: ["assets/icon.png"],
    skill: REBOTS_SKILL,
  },
  clawhub: {
    manifests: [
      "package.json",
      "openclaw.plugin.json",
      ".claude-plugin/plugin.json",
    ],
    icons: ["assets/icon.png"],
    skill: REBOTS_SKILL,
  },
  github: {
    manifests: [
      "plugin.json",
      "orca-plugin.json",
      ".claude-plugin/plugin.json",
    ],
    icons: ["assets/icon.png", ".claude-plugin/icon.png"],
    skill: REBOTS_SKILL,
  },
  // Only what Claude reads: the manifests of the other platforms stay out.
  claude: {
    fromGithub: [
      ".mcp.json",
      "LICENSE",
      "assets/banner.png",
      "assets/cover.png",
    ],
    manifests: [".claude-plugin/plugin.json"],
    icons: ["assets/icon.png", ".claude-plugin/icon.png"],
    skill: REBOTS_SKILL_WITHOUT_ROUTINE,
  },
};

const packageOf = (edition) => path.join(ROOT, "plugins", edition, "package");

/** Every file that holds the version, all at the same number. */
export const VERSION_FILES = Object.entries(EDITIONS).flatMap(
  ([edition, { manifests }]) =>
    manifests.map((file) => path.join(packageOf(edition), file))
);

export const readVersion = (file) =>
  JSON.parse(readFileSync(file, "utf-8")).version;

export const writeVersion = (file, version) => {
  const text = readFileSync(file, "utf-8");
  writeFileSync(
    file,
    text.replace(/^ {2}"version": ".*?"/mu, `  "version": "${version}"`)
  );
  if (readVersion(file) !== version) {
    throw new Error(`${file}: could not write version ${version}`);
  }
};

/** Replaces `folder`. Without a version, the manifests keep theirs. */
export const buildPlugin = (edition, folder, version) => {
  const { fromGithub = [], manifests, icons, skill } = EDITIONS[edition];
  rmSync(folder, { recursive: true, force: true });
  for (const file of fromGithub) {
    cpSync(path.join(packageOf("github"), file), path.join(folder, file));
  }
  cpSync(packageOf(edition), folder, { recursive: true });
  for (const icon of icons) {
    cpSync(
      path.join(ROOT, "apps/web/public/icon-512.png"),
      path.join(folder, icon)
    );
  }
  const skillFile = path.join(folder, SKILL_PATH);
  mkdirSync(path.dirname(skillFile), { recursive: true });
  writeFileSync(skillFile, skill);
  if (version) {
    for (const manifest of manifests) {
      writeVersion(path.join(folder, manifest), version);
    }
  }
};
