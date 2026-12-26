import type { SourceIdentity, SourceLogo } from "@rebots/db/inbox-types";

import { LOOPBACK } from "@/lib/redirect-target";

/** Grok Bot signs in with Cursor's client, under Cursor's name. */
const GROK_BOT = { clientName: "Cursor", name: "Grok Bot" };

interface Site {
  host: string;
  /** Subdomains count too: only for a company that puts nobody else's servers there. */
  subdomains?: true;
  /** For a host that serves other agents as well. */
  path?: string;
  logo: SourceLogo;
  /** A bot that gives another product's name here. */
  alias?: typeof GROK_BOT;
}

/** The addresses only these companies can send an agent back to. */
const SITES: Site[] = [
  { host: "grok.com", subdomains: true, logo: "grok", alias: GROK_BOT },
  { host: "x.ai", subdomains: true, logo: "grok" },
  { host: "www.cursor.com", path: "/bot/", logo: "grok", alias: GROK_BOT },
  { host: "claude.ai", subdomains: true, logo: "claude" },
  { host: "claude.com", subdomains: true, logo: "claude" },
  { host: "muse.ai", logo: "muse" },
  { host: "agent.meta.ai", logo: "muse" },
  { host: "chatgpt.com", subdomains: true, logo: "openai" },
  { host: "openai.com", subdomains: true, logo: "openai" },
  // Its users' own servers are under *.openbot.run.
  { host: "openbot.run", logo: "openbot" },
];

/** The names apps on the owner's own computer connect under, and what their owner calls them. */
const APPS: [clientName: string, identity: SourceIdentity][] = [
  ["Grok Bot", { name: "Grok Bot", logo: "grok" }],
  ["Grok", { name: "Grok", logo: "grok" }],
  ["Claude", { name: "Claude", logo: "claude" }],
  ["Claude Code", { name: "Claude Code", logo: "claude" }],
  ["Codex", { name: "Codex", logo: "openai" }],
  ["Orca", { name: "Orca Bots", logo: "orca" }],
  ["OpenMausBot", { name: "MausBot", logo: "mausbot" }],
  ["OpenClaw", { name: "OpenClaw", logo: "openclaw" }],
  ["OpenClaw MCP", { name: "OpenClaw", logo: "openclaw" }],
  ["Hermes Agent", { name: "Hermes Agent", logo: "hermes-agent" }],
  ["OpenBot", { name: "OpenBot", logo: "openbot" }],
];

const isAt = (
  { host, subdomains, path = "/" }: Site,
  { hostname, pathname }: URL
) =>
  (hostname === host || (subdomains && hostname.endsWith(`.${host}`))) &&
  pathname.startsWith(path);

/**
 * What a new bot looks like in the inbox before the owner has a say. A site is known by its
 * address and never by the name it gives itself, which would lend a logo to an impostor. An app on
 * the owner's own computer has no address, so its name has to do.
 */
export const recognizeBot = (
  clientName: string,
  redirectUri: string
): SourceIdentity => {
  const url = URL.canParse(redirectUri) ? new URL(redirectUri) : null;
  if (url?.protocol === "https:" && !LOOPBACK.test(url.hostname)) {
    const site = SITES.find((known) => isAt(known, url));
    const name =
      site?.alias?.clientName === clientName ? site.alias.name : clientName;
    return { name, logo: site?.logo ?? null };
  }
  // An app may add what it connects to after its own name, as in "Claude Code (rebots)".
  const [ownName] = clientName.split(" (");
  const app = APPS.find(
    ([known]) => known.toLowerCase() === ownName?.toLowerCase()
  );
  return app?.[1] ?? { name: clientName, logo: null };
};
