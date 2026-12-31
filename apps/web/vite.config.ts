import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  server: {
    port: 3001,
  },
  build: {
    rollupOptions: {
      external: [
        // resolved by workerd at runtime; node builds cannot bundle it
        "cloudflare:workers",
      ],
    },
  },
  environments: {
    client: {
      // Public, as the code is: PostHog reads them to name the file and the line of an error.
      build: { sourcemap: true },
    },
  },
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      router: {
        codeSplittingOptions: {
          // By default a pendingComponent lands in the entry, which every page loads.
          defaultBehavior: [
            ["component", "pendingComponent"],
            ["errorComponent"],
            ["notFoundComponent"],
          ],
        },
      },
    }),
    viteReact(),
  ],
});
