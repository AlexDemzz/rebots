import { describe, expect, it } from "vitest";

import { redirectTarget } from "./redirect-target";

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
