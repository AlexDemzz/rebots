import { describe, expect, it } from "vitest";

import { recognizeBot } from "./recognize-bot";

describe(recognizeBot, () => {
  it.each([
    ["Grok Bot", "https://grok.com/oauth/callback", "grok"],
    ["Claude", "https://claude.ai/api/mcp/auth_callback", "claude"],
    ["Grok Bot", "https://evil.example/callback", null],
    ["Grok Bot", "https://grok.com.evil.example/callback", null],
  ])("gives %s at %s the logo of its address", (name, uri, logo) => {
    expect(recognizeBot(name, uri)).toStrictEqual({ name, logo });
  });

  it("goes by the name of an app on the owner's computer", () => {
    expect(
      recognizeBot("Claude Code (rebots)", "http://127.0.0.1:41234/callback")
    ).toStrictEqual({ name: "Claude Code", logo: "claude" });
  });
});
