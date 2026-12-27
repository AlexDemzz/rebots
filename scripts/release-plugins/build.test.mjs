import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, describe, it } from "vitest";

import { ROOT, SKILL_PATH, buildPlugin } from "../build-plugin.mjs";
import { compareWithPublished, nextVersion } from "./version.mjs";

const work = mkdtempSync(path.join(tmpdir(), "rebots-build-test-"));

const build = (edition, version) => {
  const folder = path.join(work, edition);
  buildPlugin(edition, folder, version);
  return folder;
};
const read = (folder, file) => readFileSync(path.join(folder, file), "utf-8");

const compare = (published, version) =>
  compareWithPublished({ published, version, different: true }).state;

describe("the builds", () => {
  afterAll(() => rmSync(work, { recursive: true }));

  it("Claude's edition holds only what Claude reads", () => {
    const folder = build("claude");
    const files = readdirSync(folder, { recursive: true })
      .filter((file) => statSync(path.join(folder, file)).isFile())
      .toSorted();
    assert.deepEqual(files, [
      ".claude-plugin/icon.png",
      ".claude-plugin/plugin.json",
      ".mcp.json",
      "LICENSE",
      "README.md",
      "assets/banner.png",
      "assets/cover.png",
      "assets/icon.png",
      SKILL_PATH,
    ]);
  });

  it("every edition carries the same skill", () => {
    const plugins = path.join(ROOT, "plugins");
    const editions = readdirSync(plugins).filter((name) =>
      existsSync(path.join(plugins, name, "package"))
    );
    assert.ok(editions.includes("claude") && editions.includes("github"));
    const skills = editions.map((name) => read(build(name), SKILL_PATH));
    assert.equal(new Set(skills).size, 1);
  });

  it("a build carries the version it is asked for in every manifest", () => {
    const github = build("github", "9.8.7");
    for (const file of [
      "plugin.json",
      "orca-plugin.json",
      ".claude-plugin/plugin.json",
    ]) {
      assert.equal(JSON.parse(read(github, file)).version, "9.8.7", file);
    }
    assert.equal(
      JSON.parse(read(github, "orca-plugin.json")).manifestVersion,
      2
    );
  });

  it("versions only go up", () => {
    assert.equal(nextVersion("1.9.9", "patch"), "1.9.10");
    assert.equal(nextVersion("1.9.9", "minor"), "1.10.0");
    assert.equal(nextVersion("1.9.9"), "1.9.9");
    assert.throws(() => nextVersion("1.10.0", "1.9.0"), /older/u);
    assert.throws(() => nextVersion("1.10.0", "v2"), /not a version/u);
  });

  it("one number never names two contents", () => {
    assert.equal(compare("1.9.0", "1.10.0"), "change");
    assert.equal(compare("1.10.0", "1.10.0"), "blocked");
    assert.equal(compare("1.10.0", "1.9.0"), "blocked");
  });
});
