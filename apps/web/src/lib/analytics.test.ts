import type { CaptureResult } from "posthog-js";
import { describe, expect, it } from "vitest";

import { onlyWhatWasAgreed } from "./analytics";

const event = (
  name: CaptureResult["event"],
  properties: CaptureResult["properties"]
): CaptureResult => ({ uuid: "1", event: name, properties });

const click = (path: string) =>
  onlyWhatWasAgreed(event("$autocapture", { $pathname: path }));

describe(onlyWhatWasAgreed, () => {
  it("lets only page views out without a yes", () => {
    const cookieless = { $cookieless_mode: true, $pathname: "/" };

    expect(onlyWhatWasAgreed(event("$pageview", cookieless))).not.toBeNull();
    expect(onlyWhatWasAgreed(event("$autocapture", cookieless))).toBeNull();
    expect(onlyWhatWasAgreed(event("$pageleave", cookieless))).toBeNull();
  });

  it("counts clicks on the public pages, never in the inbox", () => {
    expect(click("/")).not.toBeNull();
    expect(click("/download/macos")).not.toBeNull();
    expect(click("/inbox")).toBeNull();
    expect(click("/oauth/consent")).toBeNull();
  });

  it("drops the query of every address, and keeps the campaign", () => {
    const sent = onlyWhatWasAgreed(
      event("$pageview", {
        $current_url: "https://rebots.app/oauth/consent?state=secret#top",
        $referrer: "https://rebots.app/inbox?item=item_1",
        utm_source: "x",
      })
    );

    expect(sent?.properties).toStrictEqual({
      $current_url: "https://rebots.app/oauth/consent",
      $referrer: "https://rebots.app/inbox",
      utm_source: "x",
    });
  });
});
