import { describe, expect, it } from "vitest";

import { postHogOf } from "./env";

const released = {
  isDevelopment: false,
  apiUrl: "https://rebots.app",
  key: "phc_test",
  host: undefined,
};

describe(postHogOf, () => {
  it("reports from the released app", () => {
    expect(postHogOf(released)).toStrictEqual({
      key: "phc_test",
      host: "https://eu.i.posthog.com",
    });
  });

  it("stays off in development, without a key, and in a build for another server", () => {
    const local = "http://localhost:3100";

    expect(postHogOf({ ...released, isDevelopment: true })).toBeNull();
    expect(postHogOf({ ...released, key: undefined })).toBeNull();
    expect(postHogOf({ ...released, apiUrl: local })).toBeNull();

    for (const host of ["", "https://eu.i.posthog.com"]) {
      expect(postHogOf({ ...released, apiUrl: local, host })).toBeNull();
    }
  });
});
