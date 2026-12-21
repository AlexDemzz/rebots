import { createFileRoute } from "@tanstack/react-router";

import { ENV } from "../env.server";

// Every "Download for macOS" link points here, so publishing a build is one variable to set.
export const Route = createFileRoute("/download/macos")({
  server: {
    handlers: {
      GET: () =>
        new Response(null, {
          status: 302,
          headers: {
            Location: ENV.MACOS_DOWNLOAD_URL || "/",
            "Cache-Control": "no-store",
          },
        }),
    },
  },
});
