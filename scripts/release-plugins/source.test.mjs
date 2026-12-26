// Real commits and pushes, to a repository in a temporary folder.

import assert from "node:assert/strict";
import {
  chmodSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, it } from "vitest";

import { gitIn, run } from "./run.mjs";
import { inspectSource, raiseVersion } from "./source.mjs";

let work;
let root;
let git;
let remote;
let checked;

const write = (file, text) => writeFileSync(path.join(root, file), text);
const read = (file) => readFileSync(path.join(root, file), "utf-8");
const remoteMain = () => gitIn(remote)("rev-parse", "main");

const raise = (fields) =>
  raiseVersion({
    root,
    files: ["version.json"],
    checked,
    message: "chore: release 2",
    write: () => write("version.json", "2"),
    ...fields,
  });

/** The remote refuses every push from here on. */
const protectMain = () => {
  const hook = path.join(remote, "hooks/pre-receive");
  writeFileSync(hook, "#!/bin/sh\necho main is protected\nexit 1\n");
  chmodSync(hook, 0o755);
};

describe("the version in this repository", () => {
  beforeEach(async () => {
    work = mkdtempSync(path.join(tmpdir(), "rebots-source-test-"));
    root = path.join(work, "clone");
    remote = path.join(work, "remote.git");
    await run("git", [
      "init",
      "--quiet",
      "--bare",
      "--initial-branch=main",
      remote,
    ]);
    await run("git", ["clone", "--quiet", remote, root]);
    git = gitIn(root);
    await git("config", "user.name", "Test");
    await git("config", "user.email", "test@users.noreply.github.com");
    write("version.json", "1");
    write("other.txt", "before");
    await git("add", ".");
    await git("commit", "--quiet", "--message=start");
    await git("push", "--quiet", "origin", "HEAD:main");
    checked = await inspectSource(root);
  });

  afterEach(() => rmSync(work, { recursive: true }));

  it("a new version is committed and pushed", async () => {
    const commit = await raise();
    assert.equal(await remoteMain(), commit);
    assert.equal(await gitIn(remote)("show", "main:version.json"), "2");
  });

  it("work staged during the checks stops the release", async () => {
    write("other.txt", "someone's work");
    await git("add", "other.txt");
    await assert.rejects(raise(), /uncommitted/u);
    assert.equal(await remoteMain(), checked);
    assert.equal(read("version.json"), "1");
  });

  it("a commit made and pushed during the checks stops the release", async () => {
    write("other.txt", "someone's work");
    await git("commit", "--quiet", "--all", "--message=theirs");
    await git("push", "--quiet", "origin", "HEAD:main");
    const theirs = await remoteMain();
    await assert.rejects(raise(), /moved during the checks/u);
    assert.equal(await remoteMain(), theirs);
  });

  it("work staged at the last moment stays out of the commit", async () => {
    const commit = await raise({
      write: () => {
        write("version.json", "2");
        write("other.txt", "someone's work");
        return git("add", "other.txt");
      },
    });
    const files = await git("show", "--name-only", "--format=", commit);
    assert.equal(files, "version.json");
    assert.equal(read("other.txt"), "someone's work");
  });

  it("a refused push leaves nothing behind, and the same command works next", async () => {
    protectMain();
    await assert.rejects(raise(), /undone[\s\S]*main is protected/u);
    assert.equal(await inspectSource(root), checked);
    assert.equal(read("version.json"), "1");

    rmSync(path.join(remote, "hooks/pre-receive"));
    assert.equal(await raise(), await remoteMain());
  });

  it("undoing a refused push keeps the work of others", async () => {
    protectMain();
    await assert.rejects(
      raise({
        write: () => {
          write("version.json", "2");
          write("other.txt", "someone's work");
          return git("add", "other.txt");
        },
      }),
      /undone/u
    );
    assert.equal(await git("status", "--porcelain"), "M  other.txt");
    assert.equal(read("other.txt"), "someone's work");
  });
});
