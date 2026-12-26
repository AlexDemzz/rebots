import { execFile } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execute = promisify(execFile);

/** Runs a command and returns what it printed. A failure carries its output. */
export const run = async (command, args, { input, ...options } = {}) => {
  const child = execute(command, args, {
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });
  child.child.stdin?.end(input);
  try {
    const { stdout } = await child;
    return stdout;
  } catch (error) {
    const output = `${error.stderr ?? ""}${error.stdout ?? ""}`
      .trim()
      .split("\n")
      .slice(-20)
      .join("\n");
    throw new Error(
      `${command} ${args.slice(0, 3).join(" ")} failed: ${output || error.message}`,
      { cause: error }
    );
  }
};

export const gitIn =
  (folder) =>
  async (...args) => {
    const output = await run("git", ["-C", folder, ...args]);
    return output.trim();
  };

/** What changes from one folder to the other, or "" when they hold the same files. */
export const diffFolders = async (before, after) => {
  try {
    await run("diff", ["-r", "-u", "-N", before, after]);
    return "";
  } catch (error) {
    if (error.cause?.code === 1) {
      return error.cause.stdout;
    }
    throw error;
  }
};

export const emptyFolder = (...parts) => {
  const folder = path.join(...parts);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  return folder;
};
