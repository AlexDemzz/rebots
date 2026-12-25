import { mcpResource } from "@rebots/auth/mcp-grant";
import type { SourceLogo } from "@rebots/db/inbox-types";

export type BotId =
  | "grok"
  | "chatgpt"
  | "claude"
  | "claude-code"
  | "openbot"
  | "openclaw"
  | "hermes-agent"
  | "another";

export interface Bot {
  id: BotId;
  name: string;
  logo: SourceLogo | null;
  /**
   * The shortest way in that its makers document: ask the bot, open a form that is already filled
   * in, run a command, or paste the address into its settings.
   */
  way: "say" | "open" | "run" | "paste";
  /** Something it can't do without, said before the first step. */
  needs?: string;
  /** Where its own settings add a connection by its address, for a bot that can't do it when asked. */
  byHand?: string;
}

/**
 * Help to connect and nothing else: no feature may depend on which bot was picked. The menus are
 * the ones in each product's docs on 2026-12-25.
 */
export const BOTS: Bot[] = [
  {
    // https://docs.grok.com/grok-bot/computer-and-apps
    id: "grok",
    name: "Grok Bot",
    logo: "grok",
    way: "say",
    byHand:
      "On a computer, open “Connect apps” in the sidebar and choose “Add a custom connector”. Name it Re:bots, pick “Remote HTTPS”, paste this address, then choose “Add plugin”.",
  },
  {
    // https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt
    id: "chatgpt",
    name: "ChatGPT",
    logo: "openai",
    way: "paste",
    needs:
      "You need ChatGPT Business, Enterprise or Edu, on the web, and an admin may have to add it. On any other plan, ChatGPT can't connect to Re:bots yet.",
    byHand:
      "Open chatgpt.com/plugins, press + and choose “Add custom MCP server”. Paste this address, then press “Create as a plugin”.",
  },
  { id: "claude", name: "Claude", logo: "claude", way: "open" },
  { id: "claude-code", name: "Claude Code", logo: "claude", way: "run" },
  {
    // https://github.com/openbot-hub/openbot/blob/HEAD/src/backend/agent/mcp-tools.ts
    id: "openbot",
    name: "OpenBot",
    logo: "openbot",
    way: "say",
    byHand:
      "Open “Marketplace”, then “Apps”, and choose “Add custom”. Paste this address, save, then choose “Sign in”.",
  },
  {
    // https://docs.openclaw.ai/tools/mcp
    id: "openclaw",
    name: "OpenClaw",
    logo: "openclaw",
    way: "say",
    byHand:
      "Open “Settings”, then “MCP”, and choose “Add server”. Name it rebots, pick “Streamable HTTP”, paste this address, then choose “Sign in”.",
  },
  {
    // https://hermesagent.com/docs/user-guide/features/mcp
    id: "hermes-agent",
    name: "Hermes Agent",
    logo: "hermes-agent",
    way: "say",
    byHand:
      "Open the MCP page of its dashboard, choose “Add” and paste this address.",
  },
  { id: "another", name: "Another bot", logo: null, way: "say" },
];

/** What to call it in a sentence. */
export const calledName = ({ id, name }: Bot) =>
  id === "another" ? "your bot" : name;

/** Claude's own link to its connector form, filled in: https://claude.com/docs/connectors/building/directory-vs-custom */
export const claudeConnectorUrl = (origin: string) => {
  const url = new URL("https://claude.ai/customize/connectors");
  url.searchParams.set("modal", "add-custom-connector");
  url.searchParams.set("connectorName", "Re:bots");
  url.searchParams.set("connectorUrl", mcpResource(origin));
  return url.href;
};

export const claudeCodeCommand = (origin: string) =>
  `claude mcp add --transport http rebots ${mcpResource(origin)}`;
