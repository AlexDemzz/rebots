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
  /**
   * Its makers' own steps to add a server by its address. Their menus and plans change, so the
   * copy links here and never repeats them.
   */
  guide?: string;
}

/** Help to connect and nothing else: no feature may depend on which bot was picked. */
export const BOTS: Bot[] = [
  {
    id: "grok",
    name: "Grok Bot",
    logo: "grok",
    way: "say",
    guide: "https://docs.grok.com/grok-bot/computer-and-apps",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    logo: "openai",
    way: "paste",
    guide:
      "https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt",
  },
  {
    id: "claude",
    name: "Claude",
    logo: "claude",
    way: "open",
    guide:
      "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp",
  },
  {
    id: "claude-code",
    name: "Claude Code",
    logo: "claude",
    way: "run",
    guide: "https://code.claude.com/docs/en/mcp",
  },
  { id: "openbot", name: "OpenBot", logo: "openbot", way: "say" },
  {
    id: "openclaw",
    name: "OpenClaw",
    logo: "openclaw",
    way: "say",
    guide: "https://docs.openclaw.ai/tools/mcp",
  },
  {
    id: "hermes-agent",
    name: "Hermes Agent",
    logo: "hermes-agent",
    way: "say",
    guide: "https://hermesagent.com/docs/user-guide/features/mcp",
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
