import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { PUBLISHER } from "../../apps/web/src/lib/publisher.ts";
import { ROOT } from "../build-plugin.mjs";
import { hasSkill } from "../rebots-skill.mjs";
import { run } from "./run.mjs";

const checkInstallPage = async () => {
  const response = await fetch("https://rebots.app/install");
  if (!hasSkill(await response.text())) {
    throw new Error(
      "rebots.app/install doesn't have this skill yet: push it to main and wait for the deploy"
    );
  }
};

const textFiles = (folder) =>
  readdirSync(folder, { recursive: true }).filter(
    (file) => /\.(?:json|md|yaml)$/u.test(file) || file === "LICENSE"
  );

/** Neither the publisher's name nor one of the settings goes out, `--changes` included. */
export const checkNames = ({ folders, changes, forbidden }) => {
  const names = [...PUBLISHER.name.split(" "), ...forbidden].map(
    (name) => new RegExp(`\\b${RegExp.escape(name)}\\b`, "iu")
  );
  const texts = [
    ["--changes", changes],
    ...folders.flatMap((folder) =>
      textFiles(folder).map((file) => [
        path.join(path.basename(folder), file),
        readFileSync(path.join(folder, file), "utf-8"),
      ])
    ),
  ];
  const found = texts
    .filter(([, text]) => names.some((name) => name.test(text)))
    .map(([where]) => where);
  if (found.length > 0) {
    throw new Error(`a private name is in ${found.join(", ")}`);
  }
};

/** Claude's own checks, on its edition and on the one other platforms read in the same format. */
export const checkEditions = async ({ github, claude }) => {
  await Promise.all(
    [claude, github].map((folder) =>
      run("claude", [
        "plugin",
        "validate",
        "--profile",
        "directory",
        "--strict",
        folder,
      ])
    )
  );
};

export const checkCode = () => ({
  "rebots.app/install has the skill": checkInstallPage,
  "tests of the server that the plugins connect to pass": () =>
    run(
      "pnpm",
      ["--filter=@rebots/api", "exec", "vitest", "run", "--maxWorkers=2"],
      { cwd: ROOT }
    ),
  "types pass": () =>
    run("pnpm", ["--filter=@rebots/api", "check-types"], { cwd: ROOT }),
  "tests of this script and lint pass": () =>
    Promise.all([
      run("pnpm", ["plugins:test"], { cwd: ROOT }),
      run("pnpm", ["exec", "ultracite", "check", "plugins", "scripts"], {
        cwd: ROOT,
      }),
    ]),
});
