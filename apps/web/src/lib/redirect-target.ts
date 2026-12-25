import type { SourceIdentity, SourceLogo } from "@rebots/db/inbox-types";

import { BOTS } from "@/components/connect/bots";

const LOOPBACK = /^(?:localhost|127\.\d+\.\d+\.\d+|\[::1\])$/u;

/**
 * Where a redirect address leads, in words. An agent picks its own name, but it can't pick this:
 * the access goes there, so it is what tells it from an impostor. Null for no usable address.
 */
export const redirectTarget = (redirectUri: string): string | null => {
  if (!URL.canParse(redirectUri)) {
    return null;
  }
  const { protocol, hostname, host } = new URL(redirectUri);
  if (protocol !== "https:" && protocol !== "http:") {
    return `the app that opens ${protocol}// links`;
  }
  return LOOPBACK.test(hostname) ? "an app on your computer" : host;
};

/** The addresses only these companies can send an agent back to. */
const HOSTS: [domain: string, logo: SourceLogo][] = [
  ["grok.com", "grok"],
  ["x.ai", "grok"],
  ["claude.ai", "claude"],
  ["claude.com", "claude"],
  ["chatgpt.com", "openai"],
  ["openai.com", "openai"],
];

/**
 * What a new bot looks like in the inbox before the owner has a say. A site is known by its
 * address and never by the name it gives itself, which would lend a logo to an impostor. An app on
 * the owner's own computer has no address, so its name has to do.
 */
export const recognizeBot = (
  clientName: string,
  redirectUri: string
): SourceIdentity => {
  const { protocol, hostname } = URL.canParse(redirectUri)
    ? new URL(redirectUri)
    : { protocol: "", hostname: "" };
  if (protocol === "https:" && !LOOPBACK.test(hostname)) {
    const known = HOSTS.find(
      ([domain]) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
    return { name: clientName, logo: known?.[1] ?? null };
  }
  // An app may add what it connects to after its own name, as in "Claude Code (rebots)".
  const [ownName] = clientName.split(" (");
  const bot = BOTS.find(
    ({ logo, name }) => logo && name.toLowerCase() === ownName?.toLowerCase()
  );
  return { name: bot?.name ?? clientName, logo: bot?.logo ?? null };
};
