import { createFileRoute } from "@tanstack/react-router";

import { ENV } from "../env.server";
import { DESKTOP_BUILDS, isDesktopPlatform } from "../lib/downloads";

// Every download link points here, so publishing the builds is one variable to set.
export const Route = createFileRoute("/download/$platform")({
  server: {
    handlers: {
      GET: ({ params }) => {
        if (!isDesktopPlatform(params.platform)) {
          return new Response("Not found", { status: 404 });
        }
        const base = ENV.DOWNLOADS_URL;
        const location = base
          ? `${base.replace(/\/+$/u, "")}/${DESKTOP_BUILDS[params.platform].file}`
          : "/";
        return new Response(null, {
          status: 302,
          headers: { Location: location, "Cache-Control": "no-store" },
        });
      },
    },
  },
});
