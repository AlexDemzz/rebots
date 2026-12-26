// Publishes the Re:bots plugin for OpenClaw to ClawHub, as @rebots/rebots, at the version of
// package/package.json.
//
//   node plugins/clawhub/publish.mjs                              a dry run, uploads nothing
//   node plugins/clawhub/publish.mjs --publish "<what changed>"   needs `npx clawhub login` once

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { buildPlugin } from "../../scripts/build-plugin.mjs";
import { CLAWHUB, CLAWHUB_PACKAGE } from "../../scripts/clawhub.mjs";

const [flag, changes, ...rest] = process.argv.slice(2);
const isDryRun = flag === undefined;
if (!isDryRun && (flag !== "--publish" || !changes || rest.length > 0)) {
  throw new Error('Pass nothing for a dry run, or --publish "<what changed>".');
}

const folder = mkdtempSync(path.join(tmpdir(), "rebots-clawhub-"));
try {
  buildPlugin("clawhub", folder);
  const versions = [
    "package.json",
    "openclaw.plugin.json",
    ".claude-plugin/plugin.json",
  ].map(
    (file) => JSON.parse(readFileSync(path.join(folder, file), "utf-8")).version
  );
  if (new Set(versions).size > 1) {
    throw new Error(`The manifests disagree: ${versions.join(", ")}`);
  }
  execFileSync(
    "npx",
    [
      "--yes",
      CLAWHUB,
      "package",
      "publish",
      folder,
      "--family=bundle-plugin",
      "--bundle-format=claude",
      "--host-targets=openclaw",
      `--name=${CLAWHUB_PACKAGE}`,
      "--display-name=Re:bots",
      "--owner=rebots",
      `--version=${versions[0]}`,
      "--topics=mcp,inbox,approvals,human-in-the-loop,decisions",
      ...(isDryRun ? ["--dry-run"] : [`--changelog=${changes}`, "--wait"]),
    ],
    { stdio: "inherit" }
  );
} finally {
  rmSync(folder, { recursive: true, force: true });
}
