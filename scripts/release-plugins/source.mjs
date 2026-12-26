// This repository: what a release is built from, and where the version is raised. Other people and
// agents may work in the same checkout, so nothing here takes or undoes more than its own files.

import { gitIn } from "./run.mjs";

/** A release is built from what is public. Returns the commit. */
export const inspectSource = async (root) => {
  const git = gitIn(root);
  await git("fetch", "--quiet", "origin", "main");
  const [branch, changed, head, remote, email] = await Promise.all([
    git("branch", "--show-current"),
    git("status", "--porcelain"),
    git("rev-parse", "HEAD"),
    git("rev-parse", "origin/main"),
    git("config", "user.email"),
  ]);
  const problems = [
    branch !== "main" && `on ${branch || "no branch"}, not main`,
    changed && `${changed.split("\n").length} uncommitted changes`,
    head !== remote && "main and origin/main differ",
    !email.endsWith("@users.noreply.github.com") &&
      "git signs with a private address",
  ].filter(Boolean);
  if (problems.length > 0) {
    throw new Error(problems.join(", "));
  }
  return head;
};

/** The checks take a while: refuses when the repository moved since. */
export const confirmSource = async (root, checked) => {
  const head = await inspectSource(root);
  if (head !== checked) {
    throw new Error("main moved during the checks: run them again");
  }
};

const isOnRemote = async (git, commit) => {
  try {
    const line = await git("ls-remote", "origin", "refs/heads/main");
    return line.startsWith(commit);
  } catch {
    return false;
  }
};

const undo = async ({ git, files, commit, checked }) => {
  if (commit) {
    // Only moves main back if it is still on our commit.
    await git("update-ref", "refs/heads/main", `${commit}^`, commit);
  }
  await git(
    "restore",
    `--source=${commit ? "HEAD" : checked}`,
    "--staged",
    "--worktree",
    "--",
    ...files
  );
};

/**
 * Commits the version files alone, after `write` changed them, and pushes that commit. When it
 * can't, it leaves the repository as it was, so that the same command can run again.
 */
export const raiseVersion = async ({
  root,
  files,
  checked,
  message,
  write,
}) => {
  await confirmSource(root, checked);
  const git = gitIn(root);
  let commit;
  try {
    await write();
    await git(
      "commit",
      "--quiet",
      `--message=${message}`,
      "--only",
      "--",
      ...files
    );
    commit = await git("rev-parse", "HEAD");
    if ((await git("rev-parse", `${commit}^`)) !== checked) {
      throw new Error("someone committed to main in the meantime");
    }
    await git(
      "push",
      "--quiet",
      "--no-follow-tags",
      "origin",
      `${commit}:refs/heads/main`
    );
  } catch (error) {
    // The answer to a push can get lost after the push went through.
    if (commit && (await isOnRemote(git, commit))) {
      return commit;
    }
    try {
      await undo({ git, files, commit, checked });
    } catch (undoError) {
      throw new Error(
        `${error.message}\nThe version commit ${commit ?? ""} could not be undone (${undoError.message}). See \`git log origin/main..main\`, then push it or remove it before you run this again.`,
        { cause: undoError }
      );
    }
    throw new Error(
      `the new version was not pushed and is undone: ${error.message}`,
      { cause: error }
    );
  }
  return commit;
};
