import { SOURCE_LOGOS } from "@rebots/db/inbox-types";
import type { SourceLogo } from "@rebots/db/inbox-types";

/** The name a source takes with each logo, as in apps/web/src/components/brand/platforms.ts. */
const NAMES: Record<SourceLogo, string> = {
  grok: "Grok Bot",
  claude: "Claude Duet",
  muse: "Muse",
  openai: "Dots",
  orca: "Orca Bots",
  mausbot: "MausBot",
  openclaw: "OpenClaw",
  "hermes-agent": "Hermes Agent",
  hark: "Hark",
  poke: "Poke",
  openbot: "OpenBot",
};

export const PLATFORMS = SOURCE_LOGOS.map((id) => ({ id, name: NAMES[id] }));

/** The name the owner wrote, or nothing when it only comes from a platform. */
export const ownName = (name: string) =>
  PLATFORMS.some((platform) => platform.name === name) ? "" : name.trim();
