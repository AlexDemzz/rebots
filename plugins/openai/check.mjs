// Checks a built plugin ZIP against OpenAI's submission rules and our own branding rules.
//
//   node plugins/openai/check.mjs <plugin.zip> [--live] [--forbid <word>]...
//
// --live also compares the OAuth endpoints with the ones the server advertises and opens the
// listing's pages. --forbid adds a word that must not appear anywhere in the package.
//
// Rules: https://developers.openai.com/plugins/deploy/submission-errors
//        https://developers.openai.com/plugins/deploy/submission

import { execFileSync } from "node:child_process";
import {
  lstatSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

import { PUBLISHER } from "../../apps/web/src/lib/publisher.ts";
import { TOOLS } from "../../packages/api/src/inbox/tools.ts";

const MIB = 1024 * 1024;
const SCHEMAS = "https://agent-plugins.org/schemas/1.0.0";
const PUBLIC_EMAIL = "contact@rebots.app";
const CATEGORIES = new Set([
  "Productivity",
  "Creativity",
  "Developer Tools",
  "Business & Operations",
  "Data & Analytics",
  "Communication",
  "Education & Research",
  "Security",
  "Finance",
  "Healthcare",
  "Travel",
  "Entertainment",
  "Other",
]);
const LISTING_URLS = [
  "websiteURL",
  "supportURL",
  "privacyPolicyURL",
  "termsOfServiceURL",
];

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    live: { type: "boolean", default: false },
    forbid: { type: "string", multiple: true, default: [] },
  },
});
const [archive] = positionals;
if (!archive) {
  throw new Error("Usage: node plugins/openai/check.mjs <plugin.zip>");
}

const problems = [];
const expect = (ok, message) => {
  if (!ok) {
    problems.push(message);
  }
};

const isObject = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const expectOnlyKeys = (value, allowed, where) => {
  for (const key of Object.keys(value ?? {})) {
    expect(allowed.includes(key), `${where}: unexpected field "${key}"`);
  }
};

const expectText = (value, max, where, { multiline = false } = {}) => {
  if (typeof value !== "string" || value.trim() === "") {
    problems.push(`${where}: missing or empty`);
    return;
  }
  expect(
    value.length <= max,
    `${where}: ${value.length} characters, the limit is ${max}`
  );
  const text = multiline ? value.replaceAll("\n", "") : value;
  expect(
    !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(text),
    `${where}: has a line break or an unsupported character`
  );
};

const expectHttps = (value, max, where, { fragment = true } = {}) => {
  expectText(value, max, where);
  const url = URL.parse(value);
  expect(url?.protocol === "https:", `${where}: not an HTTPS URL`);
  expect(!(url?.username || url?.password), `${where}: has credentials`);
  expect(fragment || !url?.hash, `${where}: has a fragment`);
};

const channel = (value) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

const luminance = (hex) => {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    channel(Number.parseInt(hex.slice(start, start + 2), 16) / 255)
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const contrast = (one, other) => {
  const [dark, light] = [luminance(one), luminance(other)].toSorted(
    (a, b) => a - b
  );
  return (light + 0.05) / (dark + 0.05);
};

const expectColor = (value, background, where) => {
  if (value === undefined) {
    return;
  }
  if (!/^#[\da-f]{6}$/iu.test(value)) {
    problems.push(`${where}: not a six-digit hex color`);
    return;
  }
  const ratio = contrast(value, background);
  expect(
    ratio >= 2,
    `${where}: ${ratio.toFixed(2)}:1 against ${background}, needs 2:1`
  );
};

const checkArchive = () => {
  expect(statSync(archive).size <= 100 * MIB, "archive: over 100 MB");
  execFileSync("unzip", ["-tqq", archive]);
  const entries = execFileSync("unzip", ["-Z1", archive], { encoding: "utf-8" })
    .split("\n")
    .filter(Boolean);
  expect(entries.length <= 5000, "archive: over 5,000 entries");
  expect(
    entries.includes("plugin.json"),
    "archive: no plugin.json at the root"
  );

  const seen = new Set();
  for (const entry of entries) {
    const segments = entry.replace(/\/$/u, "").split("/");
    expect(
      entry === entry.trim() &&
        !entry.includes("\\") &&
        !segments.some((part) => part === "" || part === "..") &&
        segments.length <= 20,
      `archive: unsafe path "${entry}"`
    );
    const key = entry.normalize("NFC").toLowerCase();
    expect(!seen.has(key), `archive: duplicate path "${entry}"`);
    seen.add(key);
    expect(
      /^(?:plugin\.json|mcp\.json|assets\/.+|skills\/.+)$/u.test(entry) &&
        !/(?:^|\/)(?:\.|__MACOSX|hooks(?:\/|\.json$))/u.test(entry),
      `archive: "${entry}" does not belong in the package`
    );
  }
};

const checkIdentity = (manifest) => {
  expectOnlyKeys(
    manifest,
    [
      "$schema",
      "name",
      "version",
      "description",
      "author",
      "homepage",
      "keywords",
      "extensions",
    ],
    "plugin.json"
  );
  expect(
    manifest.$schema === `${SCHEMAS}/plugin.schema.json`,
    "plugin.json: wrong $schema"
  );
  expectText(manifest.name, 64, "name");
  expect(
    /^[a-z\d]+(?:-[a-z\d]+)*$/u.test(manifest.name),
    "name: use lowercase letters, digits and single hyphens"
  );
  expectText(manifest.version, 64, "version");
  expect(
    /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}(?:-[\w.-]+)?$/u.test(
      manifest.version
    ),
    "version: not a semantic version"
  );
  expectText(manifest.description, 1024, "description", { multiline: true });
  expectOnlyKeys(manifest.author, ["name", "email", "url"], "author");
  expect(manifest.author?.name === "Re:bots", "author.name: not Re:bots");
  expect(manifest.author?.email === PUBLIC_EMAIL, "author.email: not public");
  expectHttps(manifest.author?.url, 2048, "author.url");
  expectHttps(manifest.homepage, 2048, "homepage");
  expect(manifest.keywords.length <= 25, "keywords: over 25");
};

const checkIcon = (root, value, where) => {
  if (typeof value !== "string" || !/^\.\/assets\/[\w-]+\.png$/u.test(value)) {
    problems.push(`${where}: expected a PNG path under ./assets/`);
    return;
  }
  const file = path.join(root, value);
  const stats = lstatSync(file, { throwIfNoEntry: false });
  if (!stats?.isFile()) {
    problems.push(`${where}: ${value} is not in the package`);
    return;
  }
  expect(stats.size <= 5 * MIB, `${where}: over 5 MiB`);
  const bytes = readFileSync(file);
  if (bytes.toString("latin1", 0, 8) !== "\u0089PNG\r\n\u001A\n") {
    problems.push(`${where}: not a PNG`);
    return;
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  expect(width === height, `${where}: ${width}×${height} is not square`);
  expect(width >= 48 && width <= 4096, `${where}: ${width}px is out of range`);
};

const checkInterface = (root, listing) => {
  expectText(listing.displayName, 30, "displayName");
  expect(listing.displayName === "Re:bots", "displayName: not Re:bots");
  expectText(listing.shortDescription, 30, "shortDescription");
  expectText(listing.longDescription, 4000, "longDescription", {
    multiline: true,
  });
  expectText(listing.developerName, 80, "developerName");
  expect(listing.developerName === "Re:bots", "developerName: not Re:bots");
  expect(CATEGORIES.has(listing.category), "category: not a supported one");
  expect(listing.capabilities.length <= 20, "capabilities: over 20");
  for (const [index, capability] of listing.capabilities.entries()) {
    expectText(capability, 120, `capabilities[${index}]`);
  }
  for (const field of LISTING_URLS) {
    expectHttps(listing[field], 1024, field);
  }

  const prompts = listing.defaultPrompt;
  expect(prompts.length <= 3, "defaultPrompt: over 3");
  for (const [index, prompt] of prompts.entries()) {
    expectText(prompt, 128, `defaultPrompt[${index}]`);
    expect(!/@\w/u.test(prompt), `defaultPrompt[${index}]: has an @mention`);
  }
  const normalized = prompts.map((prompt) =>
    prompt.normalize("NFKC").replaceAll(/\s+/gu, " ").trim()
  );
  expect(
    new Set(normalized).size === prompts.length,
    "defaultPrompt: has duplicates"
  );

  expectColor(listing.brandColor, "#ffffff", "brandColor");
  expectColor(listing.brandColorDark, "#212121", "brandColorDark");
  checkIcon(root, listing.composerIcon, "composerIcon");
  checkIcon(root, listing.logo, "logo");
};

const checkReview = (review) => {
  // test_credentials and reviewer_instructions are refused, and there is no recording yet.
  expectOnlyKeys(
    review,
    ["test_cases", "commerce", "commerce_description"],
    "review"
  );
  expect(review.commerce === false, "review.commerce: Re:bots sells nothing");
  const { positive, negative } = review.test_cases;
  expect(positive.length === 5, "review: needs exactly 5 positive cases");
  expect(negative.length === 3, "review: needs exactly 3 negative cases");

  const tools = new Set(Object.values(TOOLS));
  const covered = new Set();
  for (const [index, entry] of positive.entries()) {
    const where = `positive[${index}]`;
    expectOnlyKeys(
      entry,
      ["description", "prompt", "tools_triggered", "expected_behavior"],
      where
    );
    expectText(entry.tools_triggered, 4000, `${where}.tools_triggered`);
    for (const tool of entry.tools_triggered?.split(", ") ?? []) {
      expect(tools.has(tool), `${where}: the server has no tool "${tool}"`);
      covered.add(tool);
    }
  }
  expect(
    covered.size === tools.size,
    "review: the positive cases don't use every tool"
  );
  for (const [index, entry] of negative.entries()) {
    expectOnlyKeys(
      entry,
      ["description", "prompt", "expected_behavior"],
      `negative[${index}]`
    );
  }
  for (const [index, entry] of [...positive, ...negative].entries()) {
    for (const field of ["description", "prompt", "expected_behavior"]) {
      expectText(entry[field], 4000, `case ${index + 1}, ${field}`);
    }
  }
};

const checkMcp = (config) => {
  expectOnlyKeys(config, ["$schema", "mcpServers"], "mcp.json");
  expect(
    config.$schema === `${SCHEMAS}/mcp.schema.json`,
    "mcp.json: wrong $schema"
  );
  const servers = Object.values(config.mcpServers);
  expect(servers.length === 1, "mcp.json: needs exactly one server");
  const [server] = servers;
  expectOnlyKeys(server, ["type", "url", "extensions"], "MCP server");
  expect(server.type === "streamable-http", "MCP server: wrong type");
  expect(server.url === "https://rebots.app/mcp", "MCP server: wrong url");
  const { auth } = server.extensions["com.openai"];
  expectOnlyKeys(
    auth,
    ["type", "authorizationUrl", "tokenUrl", "registrationUrl", "client"],
    "auth"
  );
  expect(auth.type === "oauth", "auth.type: every call needs sign-in");
  for (const field of ["authorizationUrl", "tokenUrl", "registrationUrl"]) {
    expectHttps(auth[field], 2048, `auth.${field}`, { fragment: false });
  }
  expect(
    JSON.stringify(auth.client) === '{"mode":"dcr"}',
    "auth.client: only mode, set to dcr"
  );
  return { url: server.url, auth };
};

// Accepts one plain `key: value` per line, which every YAML parser reads the same way.
const readFrontMatter = (text, where) => {
  const match = /^---\n(?<head>[\s\S]*?)\n---\n(?<body>[\s\S]*)$/u.exec(text);
  if (!match) {
    problems.push(`${where}: no front matter between --- lines`);
    return {};
  }
  const fields = {};
  for (const line of match.groups.head.split("\n")) {
    const pair = /^(?<key>[a-z]+): (?<value>[A-Za-z].*)$/u.exec(line);
    if (!pair || /: | #|:$/u.test(pair.groups.value)) {
      problems.push(`${where}: "${line}" is not a plain key and value`);
    } else {
      fields[pair.groups.key] = pair.groups.value;
    }
  }
  expect(match.groups.body.trim() !== "", `${where}: no instructions`);
  return fields;
};

const checkSkills = (root, manifest, mcpUrl) => {
  const names = readdirSync(path.join(root, "skills"));
  expect(names.length > 0, "skills: needs at least one");
  for (const name of names) {
    const where = `skills/${name}`;
    const { description, name: declared } = readFrontMatter(
      readFileSync(path.join(root, where, "SKILL.md"), "utf-8"),
      where
    );
    expect(declared === name, `${where}: name differs from its folder`);
    expectText(description, 1024, `${where}: description`);
    expect(
      `${manifest.name}:${name}`.length <= 64,
      `${where}: plugin and skill name over 64 characters`
    );
    const agent = readFileSync(
      path.join(root, where, "agents/openai.yaml"),
      "utf-8"
    );
    for (const line of [
      /^interface:$/mu,
      /^ {2}display_name: ".+"$/mu,
      /^ {2}short_description: ".+"$/mu,
    ]) {
      expect(line.test(agent), `${where}/agents/openai.yaml: no ${line}`);
    }
    expect(
      agent.includes(`url: "${mcpUrl}"`),
      `${where}/agents/openai.yaml: another MCP server than mcp.json`
    );
  }
};

const gitConfig = (key) => {
  try {
    return execFileSync("git", ["config", key], { encoding: "utf-8" }).trim();
  } catch {
    return "";
  }
};

// The names come from the legal notice and git, so that this file doesn't hold them.
const checkBranding = (root, files) => {
  const names = [PUBLISHER.name, gitConfig("user.name")]
    .join(" ")
    .split(/\s+/u)
    .filter((part) => part.length > 2);
  expect(names.length > 0, "branding: no personal name to look for");
  const forbidden = [...names, gitConfig("user.email"), ...flags.forbid]
    .filter((word) => word && word !== PUBLIC_EMAIL)
    .map((word) => word.toLowerCase());

  for (const file of files) {
    const text = readFileSync(path.join(root, file), "latin1");
    const searched = `${file}\n${text}`.toLowerCase();
    for (const word of new Set(forbidden)) {
      expect(!searched.includes(word), `${file}: has a forbidden word`);
    }
    if (/\.(?:json|md|yaml)$/u.test(file)) {
      for (const [email] of text.matchAll(/[\w.+-]+@[\w-]+\.[\w.-]+/gu)) {
        expect(email === PUBLIC_EMAIL, `${file}: has the email ${email}`);
      }
      for (const [url] of text.matchAll(/https?:\/\/[^\s"`)]+/gu)) {
        expect(
          ["rebots.app", "agent-plugins.org"].includes(URL.parse(url)?.host),
          `${file}: links to ${url}`
        );
      }
    }
  }
};

const checkLive = async ({ url, auth }, listing) => {
  const { origin } = new URL(url);
  const response = await fetch(
    `${origin}/.well-known/oauth-authorization-server/api/auth`
  );
  const server = await response.json();
  expect(
    auth.authorizationUrl === server.authorization_endpoint &&
      auth.tokenUrl === server.token_endpoint &&
      auth.registrationUrl === server.registration_endpoint,
    "live: the OAuth endpoints differ from the server's metadata"
  );
  const anonymous = await fetch(url, { method: "POST" });
  expect(anonymous.status === 401, `live: ${url} answers without sign-in`);
  await Promise.all(
    LISTING_URLS.map(async (field) => {
      const page = await fetch(listing[field]);
      expect(page.ok, `live: ${field} answers ${page.status}`);
    })
  );
};

const root = mkdtempSync(path.join(tmpdir(), "rebots-plugin-"));
try {
  checkArchive();
  execFileSync("unzip", ["-qq", archive, "-d", root]);
  const files = readdirSync(root, { recursive: true }).filter((file) => {
    const stats = lstatSync(path.join(root, file));
    expect(stats.isFile() || stats.isDirectory(), `${file}: not a plain file`);
    return stats.isFile();
  });
  const readJson = (file) =>
    JSON.parse(readFileSync(path.join(root, file), "utf-8"));

  const manifest = readJson("plugin.json");
  const openai = manifest.extensions["com.openai"];
  expect(isObject(openai), "plugin.json: no com.openai extension");
  // apps and hooks can't be submitted.
  expectOnlyKeys(
    openai,
    ["interface", "onboardingSkill", "review", "publication"],
    "com.openai"
  );
  checkIdentity(manifest);
  checkInterface(root, openai.interface);
  checkReview(openai.review);
  expectOnlyKeys(openai.publication, ["release_notes"], "publication");
  expectText(openai.publication.release_notes, 4000, "release_notes", {
    multiline: true,
  });
  expect(
    files.includes(path.normalize(openai.onboardingSkill)),
    "onboardingSkill: not in the package"
  );
  const connection = checkMcp(readJson("mcp.json"));
  checkSkills(root, manifest, connection.url);
  checkBranding(root, files);
  if (flags.live) {
    await checkLive(connection, openai.interface);
  }

  if (problems.length > 0) {
    console.error(problems.map((problem) => `✗ ${problem}`).join("\n"));
    process.exitCode = 1;
  } else {
    console.log(`✓ ${files.length} files pass:\n  ${files.join("\n  ")}`);
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
