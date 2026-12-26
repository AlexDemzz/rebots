// Releases the Re:bots plugin everywhere it is listed, from the sources in plugins/.
//
//   pnpm plugins:release                                 shows the plan and the diffs, changes nothing
//   pnpm plugins:release patch                           the same, for the next version
//   pnpm plugins:release patch --execute --changes "…"   releases it
//
//   patch | minor | major | X.Y.Z   the version. Without it, the one of the manifests, which also
//                                   finishes a release that stopped halfway
//   --only=<places>, --skip=<places>   comma-separated: see PLACES
//   --execute                       pushes, publishes and sends. Needs --changes
//   --changes="<what changed>"      public: commits, the tag, ClawHub and the Hermes pull request
//   --start-claude-review           lets a changed Claude edition out: the push starts a review there
//                                   and ends the appeal of a refused version
//   --hermes-comments-read          lets the Hermes pull request move once you have read what people
//                                   wrote there, or why they closed the last one
//
// Settings of this machine: ~/.config/rebots/plugins-release.json, see plugins/README.md.

import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

import { ROOT, VERSION_FILES, writeVersion } from "../build-plugin.mjs";
import { checkCode, checkEditions, checkNames } from "./checks.mjs";
import { createPlaces } from "./places.mjs";
import { releasePlaces } from "./release.mjs";
import { confirmSource, inspectSource, raiseVersion } from "./source.mjs";
import { currentVersion, nextVersion } from "./version.mjs";

const PLACES = {
  github: "Grok, Cursor and Orca (rebots-plugin, main)",
  hermes: "Hermes Agent (catalog pull request)",
  clawhub: "OpenClaw (ClawHub)",
  claude: "Claude (rebots-plugin, claude-directory)",
  openai: "ChatGPT and Codex (ZIP)",
  openbot: "OpenBot on this machine",
};
const SETTINGS = path.join(homedir(), ".config/rebots/plugins-release.json");

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    changes: { type: "string" },
    execute: { type: "boolean", default: false },
    "hermes-comments-read": { type: "boolean", default: false },
    only: { type: "string" },
    skip: { type: "string" },
    "start-claude-review": { type: "boolean", default: false },
  },
});

const placesIn = (list) => {
  const names = list?.split(",").map((name) => name.trim()) ?? [];
  const unknown = names.filter((name) => !(name in PLACES));
  if (unknown.length > 0) {
    throw new Error(
      `Unknown place: ${unknown.join(", ")}. Choose from ${Object.keys(PLACES).join(", ")}.`
    );
  }
  return names;
};

const fromHome = (file) => file.replace(/^~(?=\/)/u, homedir());

const readSettings = () => {
  const settings = existsSync(SETTINGS)
    ? JSON.parse(readFileSync(SETTINGS, "utf-8"))
    : {};
  return {
    file: SETTINGS,
    claudeTracks: settings.claudeTracks,
    forbiddenNames: settings.forbiddenNames ?? [],
    zipFolder: fromHome(
      settings.zipFolder ?? path.join(ROOT, "plugins/openai/dist")
    ),
    openbot: settings.openbot && {
      agent: settings.openbot.agent,
      agents: fromHome(settings.openbot.agents),
      cli: fromHome(settings.openbot.cli),
    },
  };
};

if (positionals.length > 1) {
  throw new Error("Pass one version at most.");
}
const only = placesIn(flags.only);
const skipped = placesIn(flags.skip);
const chosen = Object.keys(PLACES).filter(
  (place) =>
    (only.length === 0 || only.includes(place)) && !skipped.includes(place)
);
if (chosen.length === 0) {
  throw new Error("No place is left to release to.");
}
if (flags.execute && !flags.changes?.trim()) {
  throw new Error('--execute needs --changes "<what changed>".');
}

const settings = readSettings();
const current = currentVersion();
const version = nextVersion(current, positionals[0]);
const isBump = version !== current;
const changes = flags.changes?.trim() ?? "";
const work = mkdtempSync(path.join(tmpdir(), "rebots-release-"));

let checked;
/** Returns the commit the release is built from. */
const releaseSource = async () => {
  if (!isBump) {
    await confirmSource(ROOT, checked);
    return checked.slice(0, 7);
  }
  const commit = await raiseVersion({
    root: ROOT,
    files: VERSION_FILES,
    checked,
    message: `chore(plugins): release ${version}\n\n${changes}`,
    write: () => {
      for (const file of VERSION_FILES) {
        writeVersion(file, version);
      }
    },
  });
  console.log(`✓ rebots   ${version} pushed to main`);
  return commit.slice(0, 7);
};

try {
  const { builds, places } = createPlaces({
    chosen,
    version,
    changes,
    work,
    settings,
    startClaudeReview: flags["start-claude-review"],
    hermesCommentsRead: flags["hermes-comments-read"],
  });
  process.exitCode = await releasePlaces({
    title: isBump ? `${current} → ${version}` : version,
    execute: flags.execute,
    places: chosen.map((name) => ({
      name,
      title: PLACES[name],
      ...places[name],
    })),
    checks: {
      "rebots is on main, clean and pushed": async () => {
        checked = await inspectSource(ROOT);
      },
      "no public text holds a private name": () =>
        checkNames({
          folders: [
            ...Object.values(builds),
            path.join(ROOT, "plugins/hermes"),
          ],
          changes,
          forbidden: settings.forbiddenNames,
        }),
      "both git editions pass Claude's checks": () => checkEditions(builds),
      ...checkCode(),
    },
    releaseSource,
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}
