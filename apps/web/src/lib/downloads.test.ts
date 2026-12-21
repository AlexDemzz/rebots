import { describe, expect, it } from "vitest";

import { platformFromNavigator } from "./downloads";

const desktop = (userAgent: string) =>
  platformFromNavigator({ userAgent, maxTouchPoints: 0 });

describe(platformFromNavigator, () => {
  it("offers each desktop system its own build", () => {
    expect(
      desktop(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      )
    ).toBe("windows");
    expect(
      desktop(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15"
      )
    ).toBe("macos-arm64");
    expect(
      desktop(
        "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0"
      )
    ).toBe("linux");
  });

  it("names no build for phones, tablets and Chromebooks", () => {
    expect(
      desktop(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
      )
    ).toBeNull();
    expect(
      desktop(
        "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
      )
    ).toBeNull();
    expect(
      desktop(
        "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
      )
    ).toBeNull();
  });

  it("tells an iPad asking for the desktop site from a Mac by its touch screen", () => {
    expect(
      platformFromNavigator({
        userAgent:
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
        maxTouchPoints: 5,
      })
    ).toBeNull();
  });
});
