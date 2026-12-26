import assert from "node:assert/strict";

import { describe, it } from "vitest";

import { entryFor, inspectHermes, releaseHermes } from "./hermes.mjs";

const OLD = { sha: "a".repeat(40), version: "1.0.0" };
const NEW = { sha: "b".repeat(40), version: "1.1.0" };
const identity = { name: "Test", email: "test@example.com" };
const ENTRY = "plugin-catalog/rebots.yaml";

const FORK = "AlexDemzz/hermes-agent";
const UPSTREAM = "NousResearch/hermes-agent";

/**
 * A GitHub that keeps what is written, so that a second run sees what the first one left.
 * `failing` holds the pull request commands that fail, "create" or "edit".
 */
const github = ({ entries, pullRequests = [], failing = new Set() }) => {
  const writes = [];

  const pullRequest = (action, args, input) => {
    if (action === "list") {
      return JSON.stringify(pullRequests);
    }
    if (failing.has(action)) {
      throw new Error("gh: Bad Gateway (HTTP 502)");
    }
    writes.push({ action, args, input });
    return "https://github.com/new-pull-request\n";
  };

  const createBranch = (args, input) => {
    const branch = args
      .find((arg) => arg.includes("ref=refs/heads/"))
      .split("/")
      .at(-1);
    if (entries[`${FORK}@${branch}`]) {
      throw new Error("gh: Reference already exists (HTTP 422)");
    }
    entries[`${FORK}@${branch}`] = entries[`${UPSTREAM}@main`];
    writes.push({ action: "branch", args, input });
    return "{}";
  };

  const api = (args, input) => {
    const target = args.find((arg) => arg.startsWith("repos/"));
    if (target.endsWith("/merge-upstream")) {
      return "{}";
    }
    if (target.endsWith("/git/refs")) {
      return createBranch(args, input);
    }
    if (target.endsWith("/git/ref/heads/main")) {
      return JSON.stringify({ object: { sha: "upstream-main" } });
    }
    if (args.includes("--method=PUT")) {
      const { branch, content } = JSON.parse(input);
      entries[`${FORK}@${branch}`] = Buffer.from(content, "base64").toString(
        "utf-8"
      );
      writes.push({ action: "entry", args, input });
      return "{}";
    }
    const { repository, ref } =
      /^repos\/(?<repository>[^/]+\/[^/]+)\/contents\/.*\?ref=(?<ref>.*)$/u.exec(
        target
      ).groups;
    const text = entries[`${repository}@${ref}`];
    if (!text) {
      throw new Error("gh: Not Found (HTTP 404)");
    }
    return JSON.stringify({
      content: Buffer.from(text).toString("base64"),
      sha: "blob",
    });
  };

  const gh = ([command, action, ...rest], input) =>
    command === "pr"
      ? pullRequest(action, rest, input)
      : api([action, ...rest], input);
  return {
    gh: (...args) => Promise.try(gh, ...args),
    writes,
    actions: () => writes.map(({ action }) => action),
  };
};

const listing = (fields) => ({
  number: 7,
  url: "https://github.com/listing",
  state: "OPEN",
  title: "feat(plugin-catalog): add rebots plugin",
  headRefName: "add-rebots-plugin",
  body: "",
  files: [{ path: ENTRY }],
  reviews: [],
  comments: [],
  ...fields,
});

const bump = (fields) =>
  listing({
    number: 8,
    url: "https://github.com/bump",
    title: "plugin-catalog: bump rebots to 1.0.1",
    headRefName: "rebots-1.0.1",
    ...fields,
  });

const merged = listing({ state: "MERGED" });
const release = { ...NEW, changes: "More.", identity };

describe("the Hermes catalog", () => {
  it("before the listing is merged, a release moves its pull request", async () => {
    const { gh, writes } = github({
      entries: { [`${FORK}@add-rebots-plugin`]: entryFor(OLD) },
      pullRequests: [listing()],
    });
    await releaseHermes({ ...release, gh });

    const [commit, edit] = writes;
    const sent = JSON.parse(commit.input);
    assert.equal(sent.branch, "add-rebots-plugin");
    assert.deepEqual([sent.author, sent.committer], [identity, identity]);
    assert.equal(
      Buffer.from(sent.content, "base64").toString("utf-8"),
      entryFor(NEW)
    );
    assert.equal(edit.action, "edit");
    assert.match(edit.input, new RegExp(NEW.sha, "u"));
    assert.doesNotMatch(edit.input, /\$[A-Z]/u);
    assert.equal(writes.length, 2);
  });

  it("once it is merged, a release opens a new pull request from the catalog's main", async () => {
    const { gh, writes } = github({
      entries: { [`${UPSTREAM}@main`]: entryFor(OLD) },
      pullRequests: [listing({ state: "MERGED" })],
    });
    const url = await releaseHermes({ ...release, gh });

    assert.equal(url, "https://github.com/new-pull-request");
    const created = writes.at(-1);
    assert.equal(created.action, "create");
    assert.ok(created.args.includes("--head=AlexDemzz:rebots-1.1.0"));
    assert.match(
      created.input,
      new RegExp(`${OLD.sha}\\.\\.\\.${NEW.sha}`, "u")
    );
  });

  it("an entry that already pins the version is left alone", async () => {
    const { gh, writes } = github({
      entries: { [`${UPSTREAM}@main`]: entryFor(NEW) },
    });
    await releaseHermes({ ...release, gh });
    assert.deepEqual(writes, []);
  });

  it("a listing that was closed is not opened again", async () => {
    const { gh } = github({
      entries: {},
      pullRequests: [listing({ state: "CLOSED" })],
    });
    const plan = await inspectHermes({ ...NEW, gh });
    assert.equal(plan.state, "blocked");
  });

  it("a pull request that could not be created is created by the next run", async () => {
    const failing = new Set(["create"]);
    const { gh, actions } = github({
      entries: { [`${UPSTREAM}@main`]: entryFor(OLD) },
      pullRequests: [merged],
      failing,
    });
    await assert.rejects(releaseHermes({ ...release, gh }), /502/u);
    failing.clear();
    await releaseHermes({ ...release, gh });
    assert.deepEqual(actions(), ["branch", "entry", "create"]);
  });

  it("a title and a text that could not be edited are edited by the next run", async () => {
    const failing = new Set(["edit"]);
    const open = bump();
    const { gh, writes } = github({
      entries: {
        [`${UPSTREAM}@main`]: entryFor(OLD),
        [`${FORK}@rebots-1.0.1`]: entryFor(OLD),
      },
      pullRequests: [open, merged],
      failing,
    });
    await assert.rejects(releaseHermes({ ...release, gh }), /502/u);
    failing.clear();
    await releaseHermes({ ...release, gh });

    const { action, args, input } = writes.at(-1);
    assert.equal(action, "edit");
    assert.ok(args.includes("--title=plugin-catalog: bump rebots to 1.1.0"));
    Object.assign(open, {
      title: "plugin-catalog: bump rebots to 1.1.0",
      body: input,
    });
    const plan = await inspectHermes({ ...NEW, gh });
    assert.equal(plan.state, "current");
  });

  it("a pull request where someone else wrote waits for the owner to read it", async () => {
    const { gh, actions } = github({
      entries: { [`${FORK}@add-rebots-plugin`]: entryFor(OLD) },
      pullRequests: [listing({ comments: [{ author: { login: "someone" } }] })],
    });
    await assert.rejects(
      releaseHermes({ ...release, gh }),
      /--hermes-comments-read/u
    );
    assert.deepEqual(actions(), []);
    await releaseHermes({ ...release, commentsRead: true, gh });
    assert.deepEqual(actions(), ["entry", "edit"]);
  });

  it("the owner's own comment holds nothing back", async () => {
    const { gh } = github({
      entries: { [`${FORK}@add-rebots-plugin`]: entryFor(OLD) },
      pullRequests: [
        listing({ comments: [{ author: { login: "AlexDemzz" } }] }),
      ],
    });
    const plan = await inspectHermes({ ...NEW, gh });
    assert.equal(plan.state, "change");
  });

  it("after a refused update, no new one is opened until the owner has read why", async () => {
    const { gh } = github({
      entries: { [`${UPSTREAM}@main`]: entryFor(OLD) },
      // The oldest first: the order of the answer must not matter.
      pullRequests: [merged, bump({ state: "CLOSED" })],
    });
    const plan = await inspectHermes({ ...NEW, gh });
    assert.equal(plan.state, "held");
    const read = await inspectHermes({ ...NEW, commentsRead: true, gh });
    assert.equal(read.state, "change");
  });

  it("a pull request whose branch lost the entry is blocked", async () => {
    const { gh } = github({ entries: {}, pullRequests: [listing()] });
    const plan = await inspectHermes({ ...NEW, gh });
    assert.equal(plan.state, "blocked");
  });

  it("a commit that the catalog keeps in quotes is read", async () => {
    const { gh, writes } = github({
      entries: {
        [`${UPSTREAM}@main`]: entryFor(OLD).replace(
          `sha: ${OLD.sha}`,
          `sha: "${OLD.sha}"`
        ),
      },
      pullRequests: [merged],
    });
    await releaseHermes({ ...release, gh });
    assert.ok(writes.at(-1).input.includes(`${OLD.sha}...${NEW.sha}`));
  });
});
