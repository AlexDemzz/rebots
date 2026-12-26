import path from "node:path";

import { ROOT, VERSION_FILES, readVersion } from "../build-plugin.mjs";

const SEMVER = /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/u;

/** Below 0 when `one` is older than `other`. */
export const compareVersions = (one, other) => {
  const [left, right] = [one, other].map((version) =>
    version.split(".").map(Number)
  );
  const index = left.findIndex((part, position) => part !== right[position]);
  return index === -1 ? 0 : left[index] - right[index];
};

/** The number every manifest of plugins/ carries. */
export const currentVersion = () => {
  const versions = VERSION_FILES.map(readVersion);
  if (new Set(versions).size > 1) {
    const list = VERSION_FILES.map(
      (file, index) => `  ${versions[index]}  ${path.relative(ROOT, file)}`
    );
    throw new Error(`The manifests disagree:\n${list.join("\n")}`);
  }
  return versions[0];
};

/** `asked` is a version, patch, minor or major. Nothing keeps the current one. */
export const nextVersion = (current, asked) => {
  const [major, minor, patch] = current.split(".").map(Number);
  const steps = {
    patch: `${major}.${minor}.${patch + 1}`,
    minor: `${major}.${minor + 1}.0`,
    major: `${major + 1}.0.0`,
  };
  const next = steps[asked] ?? asked ?? current;
  if (!SEMVER.test(next)) {
    throw new Error(`"${asked}" is not a version, patch, minor or major.`);
  }
  if (compareVersions(next, current) < 0) {
    throw new Error(`${next} is older than ${current}.`);
  }
  return next;
};

/**
 * What to do with a place that shows `published`. The same number never names two contents, so
 * `different` content needs a higher one.
 */
export const compareWithPublished = ({ published, version, different }) => {
  if (!different) {
    return { state: "current", summary: `${published} is out` };
  }
  if (compareVersions(version, published) <= 0) {
    return {
      state: "blocked",
      summary: `${published} is out with other content: raise the version, with patch, minor or major`,
    };
  }
  return { state: "change", summary: `${published} → ${version}` };
};
