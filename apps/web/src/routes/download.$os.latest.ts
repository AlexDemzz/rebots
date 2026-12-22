import { createFileRoute } from "@tanstack/react-router";

import { ENV } from "../env.server";
import { DESKTOP_BUILDS, findPlatform } from "../lib/downloads";

// Every download link points here, so where the builds are published is one variable to set.
export const Route = createFileRoute("/download/$os/latest")({
  server: {
    handlers: {
      GET: ({ params, request }) => {
        const platform = findPlatform(
          params.os,
          new URL(request.url).searchParams.get("arch")
        );
        if (!platform) {
          return new Response("Not found", { status: 404 });
        }
        const base = ENV.DOWNLOADS_URL;
        const location = base
          ? `${base.replace(/\/+$/u, "")}/${DESKTOP_BUILDS[platform].file}`
          : "/download";
        return new Response(null, {
          status: 302,
          headers: { Location: location, "Cache-Control": "no-store" },
        });
      },
    },
  },
});
