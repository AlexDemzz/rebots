import { describe, expect, it } from "vitest";

import { readMarkdown } from "./markdown";

const textOf = (markdown: string) =>
  readMarkdown(markdown).map(({ spans }) =>
    spans.map(({ text }) => text).join("")
  );

describe(readMarkdown, () => {
  it("keeps bold, italic, code and links", () => {
    expect(
      readMarkdown("**Ready**, *mostly*: `site.xml` [here](https://a.test)")
    ).toStrictEqual([
      {
        depth: 0,
        spans: [
          { text: "Ready", isBold: true },
          { text: ", " },
          { text: "mostly", isItalic: true },
          { text: ": " },
          { text: "site.xml", isCode: true },
          { text: " " },
          { text: "here", href: "https://a.test" },
        ],
      },
    ]);
  });

  it("never links to anything but a page or an address", () => {
    const spans = readMarkdown(
      "[a](javascript:alert(1)) [b](rebots://sign-out) [c](mailto:a@b.test)"
    ).flatMap((line) => line.spans);

    expect(spans.flatMap(({ href }) => href ?? [])).toStrictEqual([
      "mailto:a@b.test",
    ]);
    expect(spans.map(({ text }) => text).join("")).toBe("a b c");
  });

  it("keeps the words of a heading, on a line of their own", () => {
    expect(textOf("# Results **up**\n## Ads\n- live")).toStrictEqual([
      "Results up",
      "Ads",
      "live",
    ]);
  });

  it("turns an image into a link", () => {
    expect(
      readMarkdown("![Sales](https://a.test/x.png)").flatMap(
        (line) => line.spans
      )
    ).toStrictEqual([{ text: "Sales", href: "https://a.test/x.png" }]);
  });

  it.each([
    "Rename <Button> to <Action>",
    "<Button>",
    "[1]: the first draft",
    "Ad spend\n>50% came from X",
  ])("keeps %s, which is text to a bot", (text) => {
    expect(textOf(text)).toStrictEqual([text]);
  });

  it("opens the link around an image, not the image", () => {
    const [line] = readMarkdown(
      "[![Build](https://a.test/b.svg)](https://a.test/run)"
    );

    expect(line?.spans).toStrictEqual([
      { text: "Build", href: "https://a.test/run" },
    ]);
  });

  it.each([
    ["1. Keep\n2. Drop\n4. Merge", ["1.", "2.", "4."]],
    ["1. Keep\n1. Drop", ["1.", "2."]],
    ["3. Third\n2. Second", ["3.", "2."]],
    ["1. Keep\nWhy not\n2. Drop", ["1.", undefined, "2."]],
    ["We shipped in\n2026. A good year", [undefined]],
    ["```\n+ added\n```\n- Keep", [undefined, "•"]],
    ["- Keep\n* Drop", ["•", "•"]],
    ["+ 12% orders\n- 3% returns", ["+", "-"]],
  ])("marks the items of %j as the bot meant them", (text, markers) => {
    expect(readMarkdown(text).map(({ marker }) => marker)).toStrictEqual(
      markers
    );
  });

  it.each(["- One\n- Two\nAll done.", "- One\n- Two\n  wrapped\nAll done."])(
    "ends the list of %j at the sentence that follows it",
    (text) => {
      expect(readMarkdown(text).map(({ depth }) => depth)).toStrictEqual([
        1, 1, 0,
      ]);
    }
  );

  it("leaves code as it is", () => {
    expect(textOf("```\nsteps:\n- build\nname: x\n```")).toStrictEqual([
      "steps:\n- build\nname: x",
    ]);
  });

  it("numbers and nests lists", () => {
    const lines = readMarkdown("3. Three\n4. Four\n   - Inside\n\n   More");

    expect(lines.map(({ marker, depth }) => [marker, depth])).toStrictEqual([
      ["3.", 1],
      ["4.", 1],
      ["•", 2],
      [undefined, 1],
    ]);
  });

  it("keeps every line break", () => {
    expect(textOf("One\ntwo  \nthree")).toStrictEqual(["One\ntwo\nthree"]);
  });
});
