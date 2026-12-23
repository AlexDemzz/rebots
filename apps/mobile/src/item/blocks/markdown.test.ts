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

  it("drops images and HTML, and keeps the words of a heading", () => {
    expect(
      textOf("# Results\n\n![chart](https://a.test/x.png)\n\nA <b>bold</b> one")
    ).toStrictEqual(["Results", "A bold one"]);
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

  it("reads a wrapped line as one, and keeps an asked line break", () => {
    expect(textOf("One\ntwo  \nthree")).toStrictEqual(["One two\nthree"]);
  });
});
