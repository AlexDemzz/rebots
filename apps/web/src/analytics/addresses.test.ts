import { describe, expect, it } from "vitest";

import { pageOf } from "./addresses";

const paths = Object.keys(import.meta.glob("../routes/**/*.tsx"))
  .map((file) =>
    file
      .replace("../routes/", "/")
      .replace(/\.tsx$/u, "")
      .replaceAll("/_auth", "")
      .replaceAll(".", "/")
      .replace(/\/index$/u, "")
  )
  .filter((path) => !/__root|\/route$/u.test(path));

describe(pageOf, () => {
  it("knows every page of the site", () => {
    const unknown = paths.filter((path) => pageOf(path || "/") === "/:unknown");

    expect(paths).toContain("/connect");
    // Its three systems are listed by name instead.
    expect(unknown).toStrictEqual(["/download/$os"]);
  });

  it("reads a page the same with a slash at its end", () => {
    expect(pageOf("/connect/")).toBe("/connect");
    expect(pageOf("/")).toBe("/");
  });
});
