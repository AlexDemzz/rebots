import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, it } from "vitest";

import { PUBLISHER } from "../../apps/web/src/lib/publisher.ts";
import { checkNames } from "./checks.mjs";

let folder;
const check = (changes) => () =>
  checkNames({ folders: [folder], changes, forbidden: ["secret-project"] });

describe("private names", () => {
  beforeEach(() => {
    folder = mkdtempSync(path.join(tmpdir(), "rebots-names-test-"));
  });

  afterEach(() => rmSync(folder, { recursive: true }));

  it("--changes can't hold one", () => {
    assert.throws(check("As in Secret-Project."), /--changes/u);
    assert.throws(check(`By ${PUBLISHER.name}.`), /--changes/u);
    assert.doesNotThrow(check("By AlexDemzz."));
  });

  it("the Hermes entry can't hold one", () => {
    writeFileSync(path.join(folder, "rebots.yaml"), "name: secret-project\n");
    assert.throws(check(""), /rebots\.yaml/u);
  });
});
