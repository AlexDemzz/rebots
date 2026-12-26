// The two editions that live on a branch of the public repository.

import { cpSync, existsSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

import { readVersion } from "../build-plugin.mjs";
import { gitIn, run } from "./run.mjs";
import { compareWithPublished } from "./version.mjs";

const MANIFEST = ".claude-plugin/plugin.json";

/** A fresh clone, so that the owner's own folders and branches are never touched. */
export const cloneRepository = async ({ url, folder, identity }) => {
  await run("git", ["clone", "--quiet", url, folder]);
  const git = gitIn(folder);
  await git("config", "user.name", identity.name);
  await git("config", "user.email", identity.email);
  await git("config", "push.followTags", "false");
  return folder;
};

const replaceFiles = (folder, build) => {
  for (const entry of readdirSync(folder)) {
    if (entry !== ".git") {
      rmSync(path.join(folder, entry), { recursive: true });
    }
  }
  cpSync(build, folder, { recursive: true });
};

const readTag = async (git, version) =>
  (await git("tag", "--list", `v${version}`)) &&
  git("rev-parse", `v${version}^{commit}`);

const misplaced = (version, branch) =>
  `tag v${version} is not on the last commit of ${branch}: raise the version, a tag never moves`;

/** The commit of the version's tag, or "" without a tag. */
export const tagCommit = async (folder, branch, version) => {
  const git = gitIn(folder);
  const commit = await readTag(git, version);
  if (commit && commit !== (await git("rev-parse", `origin/${branch}`))) {
    throw new Error(misplaced(version, branch));
  }
  return commit;
};

export const inspectEdition = async ({
  folder,
  branch,
  build,
  version,
  tag,
}) => {
  const git = gitIn(folder);
  await git("checkout", "--quiet", "--detach", `origin/${branch}`);
  const manifest = path.join(folder, MANIFEST);
  const published = existsSync(manifest) ? readVersion(manifest) : "0.0.0";
  replaceFiles(folder, build);
  await git("add", "--all");
  const diff = await git("diff", "--cached", "--no-color");
  const plan = {
    ...compareWithPublished({ published, version, different: diff !== "" }),
    diff,
    head: await git("rev-parse", `origin/${branch}`),
  };
  if (!tag) {
    return plan;
  }

  const tagged = await readTag(git, version);
  if (plan.state === "change") {
    return tagged
      ? { ...plan, state: "blocked", summary: `tag v${version} is taken` }
      : { ...plan, summary: `${plan.summary}, tag v${version}` };
  }
  if (plan.state === "current" && !tagged) {
    return { ...plan, state: "change", summary: `tag v${version} is missing` };
  }
  if (plan.state === "current" && tagged !== plan.head) {
    return { ...plan, state: "blocked", summary: misplaced(version, branch) };
  }
  return plan;
};

/** The tags that are on commits of this branch alone. Orca follows every tag, so there must be none. */
export const tagsOnlyOn = async (folder, branch) => {
  const git = gitIn(folder);
  const commits = await git("rev-list", `origin/${branch}`, "^origin/main");
  const tags = await Promise.all(
    commits
      .split("\n")
      .filter(Boolean)
      .map((commit) => git("tag", "--points-at", commit))
  );
  return tags.flatMap((names) => names.split("\n")).filter(Boolean);
};

export const releaseEdition = async ({
  folder,
  branch,
  build,
  version,
  changes,
  source,
  tag,
}) => {
  const git = gitIn(folder);
  await git("checkout", "--quiet", "--detach", `origin/${branch}`);
  replaceFiles(folder, build);
  await git("add", "--all");
  if (await git("diff", "--cached", "--name-only")) {
    const message = `chore: release ${version}\n\n${changes}\n\nBuilt from AlexDemzz/rebots@${source}`;
    await git("commit", "--quiet", "--message", message);
  }
  const refs = [`HEAD:refs/heads/${branch}`];
  if (tag) {
    await git(
      "tag",
      "--annotate",
      `v${version}`,
      "--message",
      `${version}: ${changes}`
    );
    refs.push(`refs/tags/v${version}`);
  }
  await git(
    "push",
    "--quiet",
    "--atomic",
    "--no-follow-tags",
    "origin",
    ...refs
  );
  return git("rev-parse", "HEAD");
};
