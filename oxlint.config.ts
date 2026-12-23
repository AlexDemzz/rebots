import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import drizzle from "ultracite/oxlint/drizzle";
import react from "ultracite/oxlint/react";
import shadcn from "ultracite/oxlint/shadcn";
import tanstack from "ultracite/oxlint/tanstack";
import vitest from "ultracite/oxlint/vitest";

export default defineConfig({
  env: {
    ...core.env,
    builtin: true,
  },
  extends: [core, react, tanstack, vitest, drizzle, shadcn],
  ignorePatterns: core.ignorePatterns,
  jsPlugins: shadcn.jsPlugins,
  plugins: ["typescript", "unicorn", "oxc"],
  categories: {
    correctness: "error",
  },
  rules: {},
  overrides: [
    {
      // Every frame of the films is computed from the time, straight into the styles.
      files: ["apps/web/video/**"],
      rules: {
        "shadcn/no-inline-styles": "off",
        "shadcn/no-unknown-classes": "off",
      },
    },
  ],
});
