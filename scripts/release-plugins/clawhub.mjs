import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import { CLAWHUB, CLAWHUB_PACKAGE } from "../clawhub.mjs";
import { run } from "./run.mjs";
import { compareWithPublished } from "./version.mjs";

const clawhub = (...args) => run("npx", ["--yes", CLAWHUB, ...args]);

const sha256 = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");

/** Every file of a build, as "path hash". */
const filesOf = (build) =>
  readdirSync(build, { recursive: true })
    .filter((file) => statSync(path.join(build, file)).isFile())
    .map((file) => `${file} ${sha256(path.join(build, file))}`);

export const inspectClawhub = async ({ build, version, cli = clawhub }) => {
  const listing = JSON.parse(
    await cli("package", "inspect", CLAWHUB_PACKAGE, "--files", "--json")
  );
  const published = listing.version.files.map(
    (file) => `${file.path} ${file.sha256}`
  );
  return compareWithPublished({
    published: listing.version.version,
    version,
    different:
      new Set(published).symmetricDifference(new Set(filesOf(build))).size > 0,
  });
};

const publish = (build, version, ...flags) =>
  clawhub(
    "package",
    "publish",
    build,
    "--family=bundle-plugin",
    "--bundle-format=claude",
    "--host-targets=openclaw",
    `--name=${CLAWHUB_PACKAGE}`,
    "--display-name=Re:bots",
    "--owner=rebots",
    `--version=${version}`,
    "--topics=mcp,inbox,approvals,human-in-the-loop,decisions",
    ...flags
  );

/** ClawHub's own dry run, and the sign-in a real one needs. */
export const checkClawhub = async ({ build, version }) => {
  await Promise.all([clawhub("whoami"), publish(build, version, "--dry-run")]);
};

export const releaseClawhub = async ({ build, version, changes }) => {
  await publish(build, version, `--changelog=${changes}`, "--wait");
  return `https://clawhub.ai, ${CLAWHUB_PACKAGE} ${version}`;
};
