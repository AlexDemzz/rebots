// What each place needs and how it is released, with what holds it back.

import path from "node:path";

import { ROOT, buildPlugin } from "../build-plugin.mjs";
import { checkClawhub, inspectClawhub, releaseClawhub } from "./clawhub.mjs";
import {
  cloneRepository,
  inspectEdition,
  releaseEdition,
  tagCommit,
  tagsOnlyOn,
} from "./git-edition.mjs";
import {
  checkHermes,
  entryFor,
  inspectHermes,
  releaseHermes,
} from "./hermes.mjs";
import { buildOpenai, inspectOpenai, releaseOpenai } from "./openai.mjs";
import { inspectOpenbot, releaseOpenbot } from "./openbot.mjs";

const REPOSITORY = "git@github.com:AlexDemzz/rebots-plugin.git";
const CLAUDE_BRANCH = "claude-directory";
const CLAUDE_PORTAL = "https://claude.ai/directory/manage";
const OPENAI_PORTAL = "https://platform.openai.com/plugins";
const IDENTITY = {
  name: "AlexDemzz",
  email: "1337564+AlexDemzz@users.noreply.github.com",
};

const hold = (plan, reason) =>
  plan.state === "change" ? { ...plan, state: "held", reason } : plan;

/** `repository` and `gh` stand in for GitHub in tests. */
export const createPlaces = ({
  chosen,
  version,
  changes,
  work,
  settings,
  startClaudeReview = false,
  hermesCommentsRead = false,
  repository = REPOSITORY,
  gh,
}) => {
  const buildEdition = (edition) => {
    const folder = path.join(work, "build", edition);
    buildPlugin(edition, folder, version);
    return folder;
  };
  const clone = (name) =>
    cloneRepository({
      url: repository,
      folder: path.join(work, name),
      identity: IDENTITY,
    });

  const builds = {
    github: buildEdition("github"),
    clawhub: buildEdition("clawhub"),
    claude: buildEdition("claude"),
  };
  const githubClone = clone("github");
  // Handled where it is awaited: --only may leave this clone unused.
  githubClone.catch(() => null);
  let openaiBuild;

  const github = {
    inspect: async () => {
      const plan = await inspectEdition({
        folder: await githubClone,
        branch: "main",
        build: builds.github,
        version,
        tag: true,
      });
      return settings.claudeTracks === CLAUDE_BRANCH
        ? plan
        : hold(
            plan,
            `Claude's portal may still follow main, where a push starts a review. Set the tracked branch to ${CLAUDE_BRANCH} at ${CLAUDE_PORTAL}, then write "claudeTracks": "${CLAUDE_BRANCH}" in ${settings.file}`
          );
    },
    release: async (source) =>
      releaseEdition({
        folder: await githubClone,
        branch: "main",
        build: builds.github,
        version,
        changes,
        source,
        tag: true,
      }),
  };

  // Hermes pins the commit of the tag, which must be out first.
  const pinnedCommit = async () =>
    tagCommit(await githubClone, "main", version);
  const hermes = {
    after: "github",
    inspect: async () => {
      const sha = await pinnedCommit();
      if (!sha && !chosen.includes("github")) {
        return {
          state: "blocked",
          summary: `v${version} is not on rebots-plugin yet: release github with it`,
        };
      }
      const plan = await inspectHermes({
        sha,
        version,
        commentsRead: hermesCommentsRead,
        gh,
      });
      return plan.before
        ? {
            ...plan,
            texts: [
              plan.before,
              entryFor({ sha: sha || "<the new commit>", version }),
            ],
          }
        : plan;
    },
    check: () =>
      checkHermes({
        build: builds.github,
        version,
        cache: path.join(ROOT, "node_modules/.cache/rebots-release"),
        work,
      }),
    release: async () => {
      const sha = await pinnedCommit();
      if (!sha) {
        throw new Error(
          `v${version} is not on rebots-plugin yet: release github first`
        );
      }
      return releaseHermes({
        sha,
        version,
        changes,
        identity: IDENTITY,
        commentsRead: hermesCommentsRead,
        gh,
      });
    },
  };

  const clawhub = {
    inspect: () => inspectClawhub({ build: builds.clawhub, version }),
    check: () => checkClawhub({ build: builds.clawhub, version }),
    release: () => releaseClawhub({ build: builds.clawhub, version, changes }),
  };

  let claudeClone;
  const claude = {
    inspect: async () => {
      claudeClone = await clone("claude");
      const [plan, tags] = await Promise.all([
        inspectEdition({
          folder: claudeClone,
          branch: CLAUDE_BRANCH,
          build: builds.claude,
          version,
        }),
        tagsOnlyOn(claudeClone, CLAUDE_BRANCH),
      ]);
      if (tags.length > 0) {
        return {
          ...plan,
          state: "blocked",
          summary: `${CLAUDE_BRANCH} carries ${tags.join(", ")}: Orca follows every tag, remove it first`,
        };
      }
      return startClaudeReview
        ? plan
        : hold(
            plan,
            "The push starts a review at Claude and ends the appeal of a refused version. When none is under way, add --start-claude-review"
          );
    },
    release: (source) =>
      releaseEdition({
        folder: claudeClone,
        branch: CLAUDE_BRANCH,
        build: builds.claude,
        version,
        changes,
        source,
      }),
    byHand: (plan) =>
      plan.state === "current" && settings.claudeTracks === CLAUDE_BRANCH
        ? null
        : `Claude: check at ${CLAUDE_PORTAL} that the plugin follows ${CLAUDE_BRANCH} and that version ${version} is read. Nothing is submitted while it follows main.`,
  };

  let zip;
  const openai = {
    inspect: async () => {
      openaiBuild = buildOpenai({
        work: path.join(work, "openai"),
        version,
        forbidden: settings.forbiddenNames,
      });
      zip = await inspectOpenai({
        built: openaiBuild,
        folder: settings.zipFolder,
        version,
        work,
      });
      return zip;
    },
    release: () => releaseOpenai({ built: openaiBuild, target: zip.target }),
    byHand: () =>
      `ChatGPT and Codex: once no version is in review, upload ${zip.target} at ${OPENAI_PORTAL}. Its release notes are in plugins/openai/package/plugin.json.`,
  };

  const openbot = {
    inspect: () => inspectOpenbot({ config: settings.openbot }),
    release: () => releaseOpenbot({ config: settings.openbot }),
  };

  return {
    builds,
    places: { github, hermes, clawhub, claude, openai, openbot },
  };
};
