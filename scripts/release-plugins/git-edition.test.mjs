// Real pushes, to a repository in a temporary folder.

import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, it } from "vitest";

import { buildPlugin } from "../build-plugin.mjs";
import {
  cloneRepository,
  inspectEdition,
  releaseEdition,
  tagCommit,
  tagsOnlyOn,
} from "./git-edition.mjs";
import { gitIn, run } from "./run.mjs";

const identity = { name: "Test", email: "test@example.com" };
const CLAUDE = "claude-directory";
let work;
let remote;
let clones;

const clone = () => {
  clones += 1;
  return cloneRepository({
    url: remote,
    folder: path.join(work, `clone-${clones}`),
    identity,
  });
};

const build = (edition, version) => {
  const folder = path.join(work, `build-${edition}`);
  buildPlugin(edition, folder, version);
  return folder;
};

const edition = async (name, version) => ({
  folder: await clone(),
  branch: name === "claude" ? CLAUDE : "main",
  build: build(name, version),
  version,
  changes: "Something changed.",
  source: "abc1234",
  tag: name === "github",
});

const stateOf = async (asked) => {
  const { state } = await inspectEdition(asked);
  return state;
};

const remoteTags = () => gitIn(remote)("tag");

describe("an edition on a branch", () => {
  beforeEach(async () => {
    clones = 0;
    work = mkdtempSync(path.join(tmpdir(), "rebots-git-test-"));
    remote = path.join(work, "remote.git");
    await run("git", [
      "init",
      "--quiet",
      "--bare",
      "--initial-branch=main",
      remote,
    ]);
    const seed = await clone();
    const git = gitIn(seed);
    await git("commit", "--quiet", "--allow-empty", "--message=start");
    await git("push", "--quiet", "origin", "HEAD:main", `HEAD:${CLAUDE}`);
  });

  afterEach(() => rmSync(work, { recursive: true }));

  it("a release pushes the build and its tag, and a second run finds nothing to do", async () => {
    const first = await edition("github", "1.0.0");
    assert.equal(await stateOf(first), "change");
    const commit = await releaseEdition(first);

    assert.equal(await gitIn(remote)("rev-parse", "main"), commit);
    assert.equal(await gitIn(remote)("rev-parse", "v1.0.0^{commit}"), commit);
    assert.equal(await stateOf(await edition("github", "1.0.0")), "current");
  });

  it("a file that left the build leaves the repository", async () => {
    await releaseEdition(await edition("github", "1.0.0"));
    const next = await edition("github", "1.0.1");
    rmSync(path.join(next.build, "mcp.json"));
    await releaseEdition(next);
    const files = await gitIn(remote)("ls-tree", "-r", "--name-only", "main");
    assert.doesNotMatch(files, /^mcp\.json$/mu);
  });

  it("other content under a version that is out is refused", async () => {
    await releaseEdition(await edition("github", "1.0.0"));
    const changed = await edition("github", "1.0.0");
    appendFileSync(path.join(changed.build, "README.md"), "More.\n");
    assert.equal(await stateOf(changed), "blocked");
  });

  it("a version whose tag exists elsewhere is refused", async () => {
    await gitIn(remote)("tag", "--message=x", "v1.0.0", "main");
    const plan = await inspectEdition(await edition("github", "1.0.0"));
    assert.equal(plan.state, "blocked");
  });

  it("a release that stopped before its tag gets the tag", async () => {
    const first = await edition("github", "1.0.0");
    await releaseEdition({ ...first, tag: false });
    const again = await edition("github", "1.0.0");
    const { summary } = await inspectEdition(again);
    assert.match(summary, /tag v1\.0\.0 is missing/u);
    await releaseEdition(again);
    assert.equal(await remoteTags(), "v1.0.0");
  });

  it("Claude's branch gets no tag, and leaves main alone", async () => {
    const main = await gitIn(remote)("rev-parse", "main");
    await releaseEdition(await edition("claude", "1.0.0"));
    assert.equal(await remoteTags(), "");
    assert.equal(await gitIn(remote)("rev-parse", "main"), main);
  });

  it("a tag on Claude's branch is seen, one it shares with main is not", async () => {
    await gitIn(remote)("tag", "--message=x", "v0.9.0", "main");
    await releaseEdition(await edition("claude", "1.0.0"));
    assert.deepEqual(await tagsOnlyOn(await clone(), CLAUDE), []);
    await gitIn(remote)("tag", "--message=x", "v1.0.0", CLAUDE);
    assert.deepEqual(await tagsOnlyOn(await clone(), CLAUDE), ["v1.0.0"]);
  });

  it("a tag on another commit than the published one is refused", async () => {
    const start = await gitIn(remote)("rev-parse", "main");
    await releaseEdition({ ...(await edition("github", "1.0.0")), tag: false });
    await gitIn(remote)("tag", "--message=x", "v1.0.0", start);
    const again = await edition("github", "1.0.0");
    assert.equal(await stateOf(again), "blocked");
    await assert.rejects(tagCommit(again.folder, "main", "1.0.0"), /not on/u);
  });
});
