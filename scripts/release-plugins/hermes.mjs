// The entry in the catalog of Hermes Agent, which pins one commit of the public repository.
// Until the listing is merged, a release moves its open pull request. After that, the catalog
// wants one new pull request per version (rule 4 of plugin-catalog/README.md).

import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

import { ROOT } from "../build-plugin.mjs";
import { emptyFolder, gitIn, run } from "./run.mjs";

export const UPSTREAM = "NousResearch/hermes-agent";
const OWNER = "AlexDemzz";
const FORK = `${OWNER}/hermes-agent`;
const ENTRY = "plugin-catalog/rebots.yaml";

const fill = (file, { sha, version }) =>
  readFileSync(path.join(ROOT, "plugins/hermes", file), "utf-8")
    .replaceAll("$SHA", sha)
    .replaceAll("$VERSION", version);

export const entryFor = (values) => fill("rebots.yaml", values);

const sameText = (one, other) =>
  one.replaceAll("\r\n", "\n").trim() === other.replaceAll("\r\n", "\n").trim();

const defaultGh = (args, input) => run("gh", args, { input });

const readEntry = async (gh, repository, ref) => {
  try {
    const { content, sha } = JSON.parse(
      await gh(["api", `repos/${repository}/contents/${ENTRY}?ref=${ref}`])
    );
    return {
      text: Buffer.from(content, "base64").toString("utf-8"),
      blob: sha,
    };
  } catch (error) {
    if (error.message.includes("HTTP 404")) {
      return null;
    }
    throw error;
  }
};

/** Newest first. */
const ourPullRequests = async (gh) => {
  const found = JSON.parse(
    await gh([
      "pr",
      "list",
      `--repo=${UPSTREAM}`,
      `--author=${OWNER}`,
      "--state=all",
      "--limit=100",
      "--json=number,url,state,title,headRefName,body,files,reviews,comments",
    ])
  );
  return found
    .filter(({ files }) => files.some((file) => file.path === ENTRY))
    .toSorted((one, other) => other.number - one.number);
};

const field = (text, name) =>
  new RegExp(`^${name}: "?(?<value>[^"\\s]+)"?\\s*$`, "mu").exec(text)?.groups
    .value ?? "?";

const bumpTitle = (version) => `plugin-catalog: bump rebots to ${version}`;

const bumpRange = (before, sha) =>
  `https://github.com/AlexDemzz/rebots-plugin/compare/${field(before, "sha")}...${sha}`;

const bumpBody = ({ before, sha, version, changes }) =>
  `Moves the pin of \`rebots\` from ${field(before, "version")} to ${version}.

${changes}

- Range to review: ${bumpRange(before, sha)}
- Submitted by the owner of the plugin repository.
- \`scripts/validate_plugin_catalog.py\` and \`hermes plugins validate --install-deps\` pass on this version.
`;

/** Its text counts too: a release can stop between the entry and the text. */
const isUpToDate = ({ open, entry, listed, sha, version }) =>
  sameText(entry.text, entryFor({ sha, version })) &&
  (listed
    ? open.title === bumpTitle(version) &&
      open.body.includes(bumpRange(listed.text, sha))
    : sameText(open.body, fill("listing.md", { sha, version })));

const isDiscussed = ({ reviews, comments }) =>
  [...reviews, ...comments].some(({ author }) => author?.login !== OWNER);

const holdUnread = (plan, reason, commentsRead) =>
  commentsRead
    ? plan
    : {
        ...plan,
        state: "held",
        reason: `${reason} Read it first, then add --hermes-comments-read.`,
      };

const inspectOpen = async ({
  open,
  listed,
  sha,
  version,
  commentsRead,
  gh,
}) => {
  const entry = await readEntry(gh, FORK, open.headRefName);
  if (!entry) {
    return {
      state: "blocked",
      summary: `the branch of ${open.url} has no ${ENTRY}: see why first`,
    };
  }
  if (sha && isUpToDate({ open, entry, listed, sha, version })) {
    return { state: "current", summary: `${open.url} pins ${version}` };
  }
  const plan = {
    state: "change",
    summary: `move ${open.url}, ${field(entry.text, "version")} → ${version}`,
    open,
    listed,
    before: entry.text,
  };
  return isDiscussed(open)
    ? holdUnread(plan, "Someone wrote on that pull request.", commentsRead)
    : plan;
};

/**
 * `sha` is empty while the commit to pin isn't pushed yet: then the entry always changes.
 * `commentsRead` says that the owner has read what people wrote on the pull requests.
 */
export const inspectHermes = async ({
  sha,
  version,
  commentsRead = false,
  gh = defaultGh,
}) => {
  const [listed, pullRequests] = await Promise.all([
    readEntry(gh, UPSTREAM, "main"),
    ourPullRequests(gh),
  ]);
  if (sha && listed && sameText(listed.text, entryFor({ sha, version }))) {
    return { state: "current", summary: `the catalog has ${version}` };
  }
  const open = pullRequests.find(({ state }) => state === "OPEN");
  if (open) {
    return inspectOpen({ open, listed, sha, version, commentsRead, gh });
  }

  const [last] = pullRequests;
  if (!listed) {
    return {
      state: "blocked",
      summary: last
        ? `${last.url} was closed and the catalog has no entry: see why first`
        : "no entry and no pull request: open the first one by hand",
    };
  }
  const plan = {
    state: "change",
    summary: `new pull request, ${field(listed.text, "version")} → ${version}`,
    listed,
    before: listed.text,
  };
  return last?.state === "CLOSED"
    ? holdUnread(plan, `${last.url} was closed without a merge.`, commentsRead)
    : plan;
};

/** Leaves the branch alone when an earlier run already wrote the entry. */
const writeEntry = async ({ gh, branch, text, version, identity }) => {
  const entry = await readEntry(gh, FORK, branch);
  if (entry && sameText(entry.text, text)) {
    return;
  }
  await gh(
    ["api", "--method=PUT", `repos/${FORK}/contents/${ENTRY}`, "--input=-"],
    JSON.stringify({
      message: `feat(plugin-catalog): move rebots to ${version}`,
      branch,
      sha: entry?.blob,
      content: Buffer.from(text).toString("base64"),
      // Without them GitHub signs with the account's name.
      author: identity,
      committer: identity,
    })
  );
};

/** From the catalog's main. One that an earlier run left is used as it is. */
const createBranch = async (gh, branch) => {
  await gh([
    "api",
    "--method=POST",
    `repos/${FORK}/merge-upstream`,
    "--raw-field=branch=main",
  ]);
  const { object } = JSON.parse(
    await gh(["api", `repos/${FORK}/git/ref/heads/main`])
  );
  try {
    await gh([
      "api",
      "--method=POST",
      `repos/${FORK}/git/refs`,
      `--raw-field=ref=refs/heads/${branch}`,
      `--raw-field=sha=${object.sha}`,
    ]);
  } catch (error) {
    if (!error.message.includes("Reference already exists")) {
      throw error;
    }
  }
};

/** Returns the address of the pull request. */
export const releaseHermes = async ({
  sha,
  version,
  changes,
  identity,
  commentsRead,
  gh = defaultGh,
}) => {
  const plan = await inspectHermes({ sha, version, commentsRead, gh });
  if (plan.state === "current") {
    return plan.summary;
  }
  if (plan.state !== "change") {
    throw new Error(plan.reason ?? plan.summary);
  }
  const { listed, open } = plan;
  const text = entryFor({ sha, version });
  const body = listed
    ? bumpBody({ before: listed.text, sha, version, changes })
    : fill("listing.md", { sha, version });
  const title = listed ? [`--title=${bumpTitle(version)}`] : [];

  if (open) {
    await writeEntry({
      gh,
      branch: open.headRefName,
      text,
      version,
      identity,
    });
    await gh(
      [
        "pr",
        "edit",
        String(open.number),
        `--repo=${UPSTREAM}`,
        ...title,
        "--body-file=-",
      ],
      body
    );
    return open.url;
  }

  const branch = `rebots-${version}`;
  await createBranch(gh, branch);
  await writeEntry({ gh, branch, text, version, identity });
  const created = await gh(
    [
      "pr",
      "create",
      `--repo=${UPSTREAM}`,
      "--base=main",
      `--head=${OWNER}:${branch}`,
      ...title,
      "--body-file=-",
    ],
    body
  );
  return created.trim();
};

/** Hermes's own checks, on the plugin and on its entry. The first run downloads Hermes. */
export const checkHermes = async ({ build, version, cache, work }) => {
  const hermes = path.join(cache, "hermes-agent");
  const git = gitIn(hermes);
  if (existsSync(path.join(hermes, ".git"))) {
    await git("fetch", "--quiet", "--depth=1", "origin", "main");
    await git("checkout", "--quiet", "--detach", "FETCH_HEAD");
  } else {
    // Named only once complete: an interrupted download starts over.
    const partial = emptyFolder(cache, "hermes-agent-partial");
    await run("git", [
      "clone",
      "--quiet",
      "--depth=1",
      "--filter=blob:none",
      "--sparse",
      `https://github.com/${UPSTREAM}`,
      partial,
    ]);
    await gitIn(partial)(
      "sparse-checkout",
      "set",
      "--no-cone",
      "/*",
      ...["apps", "tests", "docs", "website", "skills", "optional-skills"].map(
        (folder) => `!/${folder}/`
      )
    );
    renameSync(partial, hermes);
  }

  const entry = path.join(work, "rebots.yaml");
  // Any commit will do. All digits, YAML would read a number.
  writeFileSync(entry, entryFor({ sha: "a".repeat(40), version }));
  // This runs Hermes's latest code: it gets none of the tokens of this shell.
  const { HOME, LANG, PATH } = process.env;
  const env = { HOME, LANG, PATH, HERMES_HOME: path.join(work, "hermes-home") };
  await Promise.all([
    run(
      "uv",
      [
        "run",
        "--quiet",
        "--no-project",
        "--with=ruamel.yaml",
        "python",
        "scripts/validate_plugin_catalog.py",
        entry,
      ],
      { cwd: hermes, env }
    ),
    run(
      "uv",
      [
        "run",
        "--quiet",
        "--no-dev",
        "--python=3.14",
        "python",
        "-m",
        "hermes_cli.main",
        "plugins",
        "validate",
        build,
        "--install-deps",
      ],
      { cwd: hermes, env }
    ),
  ]);
};
