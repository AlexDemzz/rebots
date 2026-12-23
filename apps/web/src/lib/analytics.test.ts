import type { CaptureResult } from "posthog-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { onlyWhatWasAgreed } from "./analytics";

const event = (
  name: CaptureResult["event"],
  properties: CaptureResult["properties"]
): CaptureResult => ({ uuid: "1", event: name, properties });

const click = (path: string) =>
  onlyWhatWasAgreed(event("$autocapture", { $pathname: path }));

const pageview = () =>
  onlyWhatWasAgreed(event("$pageview", { $pathname: "/" }))?.properties;

describe(onlyWhatWasAgreed, () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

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
      app: "web",
    });
  });

  it("tells the page views of the desktop app, with its version once it gives one", () => {
    vi.stubGlobal("window", { rebotsDesktop: { version: "0.4.0" } });

    expect(pageview()).toMatchObject({ app: "desktop", app_version: "0.4.0" });

    vi.stubGlobal("window", { rebotsDesktop: {} });

    expect(pageview()).toStrictEqual({ $pathname: "/", app: "desktop" });

    vi.stubGlobal("window", {});

    expect(pageview()).toStrictEqual({ $pathname: "/", app: "web" });
  });
});
