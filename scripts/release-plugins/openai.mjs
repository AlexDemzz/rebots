import { cpSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";

import { buildOpenaiZip } from "../../plugins/openai/build.mjs";
import { diffFolders, emptyFolder, run } from "./run.mjs";

const zipFor = (folder, version) =>
  path.join(folder, `rebots-openai-plugin-${version}.zip`);

export const buildOpenai = ({ work, version, forbidden }) =>
  buildOpenaiZip(work, {
    flags: ["--live", ...forbidden.map((name) => `--forbid=${name}`)],
    version,
    stdio: "pipe",
  });

export const inspectOpenai = async ({ built, folder, version, work }) => {
  const target = zipFor(folder, version);
  if (!existsSync(target)) {
    return { state: "change", summary: `write ${target}`, target };
  }
  const existing = emptyFolder(work, "openai-existing");
  await run("unzip", ["-qq", target, "-d", existing]);
  return (await diffFolders(existing, built.unpacked))
    ? {
        state: "blocked",
        summary: `${target} has other content: raise the version, or delete that ZIP if nobody uploaded it`,
        target,
      }
    : { state: "current", summary: `${target} is ready`, target };
};

export const releaseOpenai = ({ built, target }) => {
  mkdirSync(path.dirname(target), { recursive: true });
  cpSync(built.archive, target);
  return target;
};
