// Publishes the Re:bots plugin for OpenClaw to ClawHub, as @rebots/rebots, at the version of
// package/package.json.
//
//   node plugins/clawhub/publish.mjs "<what changed>"   needs `npx clawhub login` once
//   node plugins/clawhub/publish.mjs --dry-run          uploads nothing

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { buildPlugin } from "../../scripts/build-plugin.mjs";
import { CLAWHUB, CLAWHUB_PACKAGE } from "../../scripts/clawhub.mjs";

const [changes] = process.argv.slice(2);
if (!changes) {
  throw new Error("Say what changed, or pass --dry-run.");
}
const isDryRun = changes === "--dry-run";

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
