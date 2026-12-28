// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { MarkdownText } from "./markdown-text";

describe(MarkdownText, () => {
  afterEach(cleanup);

  it("draws a bot's recap as one list, with its bold and its links", () => {
    render(
      <MarkdownText
        text={
          "Recap\n\n- **Ads**: live\n- [App](https://a.test): sent\n\nThat is all"
        }
      />
    );

    const items = within(screen.getByRole("list")).getAllByRole("listitem");

    expect(items.map((item) => item.textContent)).toStrictEqual([
      "•Ads: live",
      "•App: sent",
    ]);
    expect(screen.getByText("Ads").tagName).toBe("STRONG");
    expect(screen.getByRole("link", { name: "App" })).toHaveProperty(
      "href",
      "https://a.test/"
    );
  });
});
