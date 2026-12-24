import { getDefaultConfig } from "expo/metro-config";
import { getPostHogExpoConfig } from "posthog-react-native/metro";
import { withUniwindConfig } from "uniwind/metro";

// Expo finds the workspace by itself: no watchFolders and no nodeModulesPaths here.
// PostHog puts an id in the bundle, which leads from an error report to the source map of its build.
const config = getPostHogExpoConfig(import.meta.dirname, { getDefaultConfig });

// Uniwind replaces the transformer, so its wrapper comes last. Its paths are read from the folder
// Metro starts in: always start it from apps/mobile.
export default withUniwindConfig(config, {
  cssEntryFile: "./src/global.css",
  dtsFile: "./uniwind-types.d.ts",
});
