// @vitest-environment jsdom
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const openPage = async () => {
  vi.resetModules();
  const { CookieToast } = await import("./cookie-toast");
  const { useConsent } = await import("@/analytics/posthog");
  const Page = () => (
    <>
      <output>{useConsent().choice}</output>
      <CookieToast posthogKey="phc_test" />
    </>
  );
  const router = createRouter({
    routeTree: createRootRoute({ component: Page }),
    history: createMemoryHistory(),
  });
  render(<RouterProvider router={router} />);
  await waitFor(() => {
    expect(screen.getByRole("status").textContent).toBe("pending");
  });
};

describe("the question about usage statistics", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", () => Promise.resolve(Response.json({})));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("is asked in a browser", async () => {
    await openPage();

    expect(screen.queryByRole("button", { name: "Allow" })).not.toBeNull();
  });

  it("is never asked in the desktop app", async () => {
    vi.stubGlobal("rebotsDesktop", { version: "0.4.0" });
    await openPage();

    expect(screen.queryByRole("button")).toBeNull();
  });
});
