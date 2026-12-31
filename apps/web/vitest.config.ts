import { defineConfig } from "vitest/config";

// Unit tests only need the path aliases, not the app's Vite plugins.
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    // So that each page of a test loads it anew.
    server: { deps: { inline: ["posthog-js"] } },
  },
});
