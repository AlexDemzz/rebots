// Lets a test run a library that needs React Native: these are the parts PostHog reads.
import { registerHooks } from "node:module";

const PARTS = `
module.exports = {
  AppState: { currentState: "active", addEventListener: () => ({ remove() {} }) },
  Dimensions: { get: () => ({ width: 400, height: 800 }) },
  NativeModules: {},
  Platform: {
    OS: "ios",
    Version: "26.4",
    constants: { systemName: "iOS" },
    select: (options) => options.ios ?? options.default,
  },
  StyleSheet: { create: (styles) => styles },
};`;

const URL = "stand-in:react-native";

registerHooks({
  resolve: (specifier, context, next) =>
    /^react-native(?:$|\/)/u.test(specifier)
      ? { url: URL, format: "commonjs", shortCircuit: true }
      : next(specifier, context),
  load: (url, context, next) =>
    url === URL
      ? { format: "commonjs", source: PARTS, shortCircuit: true }
      : next(url, context),
});
