import { describe, expect, it } from "vitest";

import { recognizeBot, redirectTarget } from "./redirect-target";

describe(redirectTarget, () => {
  it.each([
    ["https://claude.ai/api/mcp/auth_callback", "claude.ai"],
    ["https://claude.ai@evil.example/callback", "evil.example"],
    ["https://claude.ai.evil.example/callback", "claude.ai.evil.example"],
    ["https://xn--clade-9ya.example/", "xn--clade-9ya.example"],
    ["http://127.0.0.1:33418/callback", "an app on your computer"],
    ["http://localhost:8080/", "an app on your computer"],
    ["https://localhost.evil.example/", "localhost.evil.example"],
    [
      "cursor://anysphere.cursor/callback",
      "the app that opens cursor:// links",
    ],
    ["", null],
  ])("says where %s leads", (uri, target) => {
    expect(redirectTarget(uri)).toBe(target);
  });
});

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
