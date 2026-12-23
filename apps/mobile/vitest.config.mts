import path from "node:path";

import { defineConfig } from "vitest/config";

export default defineConfig({
  define: { __DEV__: false },
  resolve: { alias: { "@": path.join(import.meta.dirname, "src") } },
  test: { setupFiles: ["./testing/react-native.mjs"] },
});
