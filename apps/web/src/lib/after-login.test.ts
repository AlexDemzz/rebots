import { describe, expect, it } from "vitest";

import { afterLogin } from "./after-login";

describe("where a sign-in leads", () => {
  it("is the page of the app that the link was for", () => {
    expect(afterLogin({ next: "/sources/src_1" })).toBe("/sources/src_1");
  });

  it.each([
    "https://evil.test/sources",
    "//evil.test/sources",
    "/\\evil.test/sources",
    "/sources/../api/auth/sign-out",
    "/sources/%2e%2e/api/auth/sign-out",
  ])("is never %s", (next) => {
    expect(afterLogin({ next })).toBe("/inbox?view=needs");
  });
});
