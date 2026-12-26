import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, it } from "vitest";

import { inspectClawhub } from "./clawhub.mjs";

const PUBLISHED = { "README.md": "Read me", "assets/icon.png": "icon" };
let build;

const cli = () =>
  Promise.resolve(
    JSON.stringify({
      version: {
        version: "1.0.0",
        files: Object.entries(PUBLISHED).map(([file, text]) => ({
          path: file,
          sha256: createHash("sha256").update(text).digest("hex"),
        })),
      },
    })
  );

const stateOf = async (files, version = "1.0.0") => {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(build, file)), { recursive: true });
    writeFileSync(path.join(build, file), text);
  }
  const { state } = await inspectClawhub({ build, version, cli });
  return state;
};

describe("what ClawHub has", () => {
  beforeEach(() => {
    build = mkdtempSync(path.join(tmpdir(), "rebots-clawhub-test-"));
  });

  afterEach(() => rmSync(build, { recursive: true }));

  it("the same files are current", async () => {
    assert.equal(await stateOf(PUBLISHED), "current");
  });

  it("a new file goes out with a new version", async () => {
    const files = { ...PUBLISHED, "NEW.md": "New" };
    assert.equal(await stateOf(files, "1.0.1"), "change");
  });

  it("another icon needs a new version", async () => {
    const files = { ...PUBLISHED, "assets/icon.png": "other" };
    assert.equal(await stateOf(files), "blocked");
  });

  it("a removed file needs a new version", async () => {
    assert.equal(await stateOf({ "README.md": "Read me" }), "blocked");
  });
});
