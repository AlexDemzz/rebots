import { getDefaultConfig } from "expo/metro-config";
import { withUniwindConfig } from "uniwind/metro";

// Expo finds the workspace by itself: no watchFolders and no nodeModulesPaths here.
const config = getDefaultConfig(import.meta.dirname);

// Uniwind replaces the transformer, so its wrapper comes last. Its paths are read from the folder
// Metro starts in: always start it from apps/mobile.
export default withUniwindConfig(config, {
  cssEntryFile: "./src/global.css",
  dtsFile: "./uniwind-types.d.ts",
});
