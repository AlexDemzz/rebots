import { loadRepoStars } from "@rebots/api/repo-stars";
import { createServerFn } from "@tanstack/react-start";
import { waitUntil } from "cloudflare:workers";

import { ENV } from "@/env.server";

export const getRepoStars = createServerFn({ method: "GET" }).handler(() =>
  loadRepoStars({
    store: ENV.REPO_STARS,
    githubToken: ENV.REBOTS_GITHUB_TOKEN,
    waitUntil,
  })
);
