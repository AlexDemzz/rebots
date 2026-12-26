// What holds a place back, on a copy of the public repository in a temporary folder.

import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, it } from "vitest";

import { createPlaces } from "./places.mjs";
import { releasePlaces } from "./release.mjs";
import { gitIn, run } from "./run.mjs";

const TRACKED = { claudeTracks: "claude-directory" };
let work;
let repository;

const placesFor = (chosen, { settings = TRACKED, ...fields } = {}) =>
  createPlaces({
    chosen,
    version: "9.0.0",
    changes: "Something changed.",
    work: mkdtempSync(path.join(work, "run-")),
    settings: { file: "settings.json", forbiddenNames: [], ...settings },
    repository,
    gh: () => Promise.reject(new Error("GitHub must not be called")),
    ...fields,
  }).places;

const githubWith = async (settings) => {
  const { github } = placesFor(["github"], { settings });
  const { state } = await github.inspect();
  return state;
};

describe("the places", () => {
  beforeEach(async () => {
    work = mkdtempSync(path.join(tmpdir(), "rebots-places-test-"));
    repository = path.join(work, "remote.git");
    const seed = path.join(work, "seed");
    await run("git", [
      "init",
      "--quiet",
      "--bare",
      "--initial-branch=main",
      repository,
    ]);
    await run("git", ["clone", "--quiet", repository, seed]);
    const git = gitIn(seed);
    await git("config", "user.name", "Test");
    await git("config", "user.email", "test@example.com");
    await git("commit", "--quiet", "--allow-empty", "--message=start");
    await git(
      "push",
      "--quiet",
      "origin",
      "HEAD:main",
      "HEAD:claude-directory"
    );
  });

  afterEach(() => rmSync(work, { recursive: true }));

  it("github is held until the settings say that Claude follows its own branch", async () => {
    assert.equal(await githubWith({}), "held");
    assert.equal(await githubWith({ claudeTracks: "main" }), "held");
    assert.equal(await githubWith(TRACKED), "change");
  });

  it("claude is held until a review is asked for", async () => {
    const held = await placesFor(["claude"]).claude.inspect();
    assert.equal(held.state, "held");
    const asked = await placesFor(["claude"], {
      startClaudeReview: true,
    }).claude.inspect();
    assert.equal(asked.state, "change");
  });

  it("hermes without github raises no version when the tag is missing", async () => {
    const { hermes } = placesFor(["hermes"]);
    // The reason matters: GitHub failing would block it too.
    const { summary } = await hermes.inspect();
    assert.match(summary, /release github with it/u);

    let raised = false;
    const code = await releasePlaces({
      title: "9.0.0",
      execute: true,
      places: [
        {
          name: "hermes",
          title: "Hermes",
          after: hermes.after,
          inspect: hermes.inspect,
          release: hermes.release,
        },
      ],
      checks: {},
      releaseSource: () => {
        raised = true;
      },
      log: () => null,
    });
    assert.equal(code, 1);
    assert.equal(raised, false);
  });
});
