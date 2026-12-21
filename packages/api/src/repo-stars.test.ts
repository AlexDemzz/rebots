import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { loadRepoStars } from "./repo-stars";
import type { StarStore } from "./repo-stars";

const NOW = Date.UTC(2026, 11, 21, 12);
const MINUTE = 60 * 1000;

const github = vi.fn<typeof fetch>();
const store = {
  get: vi.fn<StarStore["get"]>(),
  put: vi.fn<StarStore["put"]>(),
};
const background: Promise<unknown>[] = [];

const load = (githubToken = "test-token") =>
  loadRepoStars({
    store,
    githubToken,
    waitUntil: (promise) => background.push(promise),
  });

const storedCopy = (age: number, stars = 10) =>
  store.get.mockResolvedValue({ stars, fetchedAt: NOW - age });

const answerWithStars = (stars: number) =>
  github.mockResolvedValue(Response.json({ stargazers_count: stars }));

const backgroundWork = () => Promise.all(background);

const written = () => JSON.parse(String(store.put.mock.calls[0]?.[1]));

describe(loadRepoStars, () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
    vi.stubGlobal("fetch", github);
    background.length = 0;
    github.mockReset();
    store.get.mockReset();
    store.put.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("serves a fresh copy without asking GitHub", async () => {
    storedCopy(5 * MINUTE);

    await expect(load()).resolves.toBe(10);

    expect(github).not.toHaveBeenCalled();
    expect(background).toHaveLength(0);
  });

  it("serves a stale copy without waiting for GitHub to answer", async () => {
    storedCopy(11 * MINUTE);
    github.mockReturnValue(Promise.withResolvers<Response>().promise);

    await expect(load()).resolves.toBe(10);

    expect(background).toHaveLength(1);
  });

  it("stores the count GitHub gives for a stale copy", async () => {
    storedCopy(11 * MINUTE);
    answerWithStars(12);

    await load();
    await backgroundWork();

    expect(written()).toStrictEqual({ stars: 12, fetchedAt: NOW });
  });

  it("has no count before the first refresh, and asks GitHub for one", async () => {
    store.get.mockResolvedValue(null);
    answerWithStars(3);

    await expect(load()).resolves.toBeNull();

    await backgroundWork();

    expect(written()).toStrictEqual({ stars: 3, fetchedAt: NOW });
  });

  it("keeps the stored copy when GitHub fails", async () => {
    storedCopy(11 * MINUTE);
    github.mockResolvedValue(new Response("not found", { status: 404 }));

    await expect(load()).resolves.toBe(10);

    await backgroundWork();

    expect(store.put).not.toHaveBeenCalled();
  });

  it("treats an entry of another shape as missing", async () => {
    store.get.mockResolvedValue({ count: 10 });
    answerWithStars(4);

    await expect(load()).resolves.toBeNull();

    await backgroundWork();

    expect(written()).toStrictEqual({ stars: 4, fetchedAt: NOW });
  });

  it("has no count when KV can't be read", async () => {
    store.get.mockRejectedValue(new Error("KV unavailable"));
    answerWithStars(5);

    await expect(load()).resolves.toBeNull();

    await backgroundWork();
  });

  it("sends the token to GitHub", async () => {
    store.get.mockResolvedValue(null);
    answerWithStars(1);

    await load();
    await backgroundWork();

    const headers = new Headers(github.mock.calls[0]?.[1]?.headers);

    expect(headers.get("authorization")).toBe("Bearer test-token");
  });

  it("asks GitHub anonymously without a token", async () => {
    store.get.mockResolvedValue(null);
    answerWithStars(1);

    await load("");
    await backgroundWork();

    const headers = new Headers(github.mock.calls[0]?.[1]?.headers);

    expect(headers.has("authorization")).toBeFalsy();
  });
});
