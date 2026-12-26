import { SOURCE_LOGOS } from "@rebots/db/inbox-types";
import type { SourceLogo } from "@rebots/db/inbox-types";
import { describe, expect, it } from "vitest";

import { recognizeBot } from "./recognize-bot";

/** What each bot really signs in with, from its source, its client metadata or our own sign-ins. */
const BOTS: [
  clientName: string,
  redirectUri: string,
  name: string,
  logo: SourceLogo,
][] = [
  [
    "Cursor",
    "https://www.cursor.com/bot/mcp/oauth/callback",
    "Grok Bot",
    "grok",
  ],
  [
    "Cursor",
    "https://grok.com/connectors-oauth-exchange-code/",
    "Grok Bot",
    "grok",
  ],
  ["Grok", "https://grok.com/connectors-oauth-exchange-code/", "Grok", "grok"],
  [
    "Grok",
    "https://console.x.ai/connectors-oauth-exchange-code/",
    "Grok",
    "grok",
  ],
  ["Grok", "http://127.0.0.1:8787/callback", "Grok", "grok"],
  ["Claude", "https://claude.ai/api/mcp/auth_callback", "Claude", "claude"],
  [
    "Claude Code (rebots)",
    "http://localhost:41234/callback",
    "Claude Code",
    "claude",
  ],
  ["Muse", "https://agent.meta.ai/api/hatch/oauth/callback", "Muse", "muse"],
  ["Muse", "https://muse.ai/api/hatch/oauth/callback", "Muse", "muse"],
  [
    "ChatGPT",
    "https://chatgpt.com/connector/oauth/_JPblq7DDSX3",
    "ChatGPT",
    "openai",
  ],
  ["Codex", "http://127.0.0.1:41234/callback", "Codex", "openai"],
  ["Orca", "http://127.0.0.1:41234/callback", "Orca Bots", "orca"],
  [
    "OpenMausBot",
    "http://127.0.0.1:41234/mcp-oauth/callback",
    "MausBot",
    "mausbot",
  ],
  [
    "OpenClaw MCP",
    "http://127.0.0.1:41234/oauth/callback",
    "OpenClaw",
    "openclaw",
  ],
  [
    "Hermes Agent",
    "http://127.0.0.1:27890/callback",
    "Hermes Agent",
    "hermes-agent",
  ],
  ["OpenBot", "http://127.0.0.1:28417/mcp-auth", "OpenBot", "openbot"],
  ["OpenBot", "openbot://mcp-auth", "OpenBot", "openbot"],
  ["OpenBot", "https://openbot.run/mcp-sign-in/web", "OpenBot", "openbot"],
  ["OpenBot", "https://openbot.run/mcp-sign-in/app", "OpenBot", "openbot"],
];

describe(recognizeBot, () => {
  it.each(BOTS)("knows %s at %s", (clientName, redirectUri, name, logo) => {
    expect(recognizeBot(clientName, redirectUri)).toStrictEqual({ name, logo });
  });

  it("knows a bot for every logo", () => {
    expect(new Set(BOTS.map((bot) => bot[3]))).toStrictEqual(
      new Set(SOURCE_LOGOS)
    );
  });

  it.each([
    ["Grok Bot", "https://evil.example/callback"],
    ["Grok Bot", "https://grok.com.evil.example/callback"],
    // People host servers and bots of their own under these.
    ["OpenBot", "https://someone.openbot.run/mcp-sign-in/web"],
    ["OpenMausBot", "https://bots.someone.example/mcp-oauth/callback"],
    // Cursor's own agents, not Grok Bot.
    ["Cursor", "https://www.cursor.com/agents/mcp/oauth/callback"],
  ])("lends no logo to %s at %s", (name, redirectUri) => {
    expect(recognizeBot(name, redirectUri)).toStrictEqual({ name, logo: null });
  });
});
