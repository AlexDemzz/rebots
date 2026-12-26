import assert from "node:assert/strict";

import { describe, it } from "vitest";

import { releasePlaces } from "./release.mjs";

const setup = ({
  states,
  failing = [],
  checks = {},
  execute = true,
  sourceError,
}) => {
  const released = [];
  const lines = [];
  const places = Object.entries(states).map(([name, state]) => ({
    name,
    title: name,
    after: name === "hermes" ? "github" : undefined,
    inspect: () => ({ state, summary: "" }),
    release: () => {
      if (failing.includes(name)) {
        throw new Error("no network");
      }
      released.push(name);
      return "done";
    },
    byHand: () => `finish ${name} by hand`,
  }));
  return {
    released,
    lines,
    options: {
      title: "1.0.0",
      execute,
      places,
      checks,
      releaseSource: () => {
        if (sourceError) {
          throw new Error(sourceError);
        }
        released.push("source");
        return "abc1234";
      },
      log: (line) => lines.push(line),
    },
  };
};

describe("a release", () => {
  it("a dry run releases nothing and still says what is by hand", async () => {
    const { released, lines, options } = setup({
      states: { github: "change" },
      execute: false,
    });
    assert.equal(await releasePlaces(options), 0);
    assert.deepEqual(released, []);
    assert.ok(lines.some((line) => line.includes("finish github by hand")));
  });

  it("a failed check stops everything, the source included", async () => {
    const { released, options } = setup({
      states: { github: "change" },
      checks: {
        lint: () => {
          throw new Error("one problem");
        },
      },
    });
    assert.equal(await releasePlaces(options), 1);
    assert.deepEqual(released, []);
  });

  it("only the places that changed are released", async () => {
    const { released, options } = setup({
      states: {
        github: "change",
        hermes: "change",
        clawhub: "current",
        openbot: "skipped",
      },
    });
    assert.equal(await releasePlaces(options), 0);
    assert.deepEqual(released, ["source", "github", "hermes"]);
  });

  it("a place that fails holds back what depends on it, not the others", async () => {
    const { released, options } = setup({
      states: { github: "change", hermes: "change", clawhub: "change" },
      failing: ["github"],
    });
    assert.equal(await releasePlaces(options), 1);
    assert.deepEqual(released, ["source", "clawhub"]);
  });

  it("what depends on a held place is held with it", async () => {
    const { released, options } = setup({
      states: { github: "held", hermes: "change", clawhub: "change" },
    });
    assert.equal(await releasePlaces(options), 1);
    assert.deepEqual(released, ["source", "clawhub"]);
  });

  it("the version stays as it is when no place takes the release", async () => {
    const { released, options } = setup({
      states: { claude: "held", clawhub: "current" },
    });
    assert.equal(await releasePlaces(options), 1);
    assert.deepEqual(released, []);
  });

  it("a version that could not be pushed is reported, and nothing is released", async () => {
    const { released, lines, options } = setup({
      states: { github: "change", clawhub: "current" },
      sourceError: "main is protected",
    });
    assert.equal(await releasePlaces(options), 1);
    assert.deepEqual(released, []);
    const output = lines.join("\n");
    assert.match(output, /✗ rebots {3}main is protected/u);
    assert.match(output, /Not released: github\..*run the same command again/u);
  });

  it("nothing is to finish by hand at a place that was not released", async () => {
    const { lines, options } = setup({
      states: { openai: "change", claude: "blocked", clawhub: "current" },
      failing: ["openai"],
    });
    await releasePlaces(options);
    assert.deepEqual(
      lines.filter((line) => line.includes("by hand")),
      ["  • finish clawhub by hand"]
    );
  });
});
