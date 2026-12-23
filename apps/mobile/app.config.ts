import type { ExpoConfig } from "expo/config";

// The development build installs beside the released app. The server only trusts its scheme when it
// runs on the developer's own machine (packages/auth/src/index.ts).
const isDevelopment = process.env.APP_VARIANT === "development";

const PAPER = "#f9f7ee";
const NIGHT = "#0f0f0f";

const config: ExpoConfig = {
  name: isDevelopment ? "Re:bots Dev" : "Re:bots",
  slug: "rebots",
  version: "0.1.0",
  scheme: isDevelopment ? "rebots-dev" : "rebots",
  platforms: ["ios", "android"],
  orientation: "default",
  userInterfaceStyle: "automatic",
  icon: "./assets/images/icon.png",
  ios: {
    supportsTablet: true,
    bundleIdentifier: isDevelopment
      ? "app.rebots.mobile.dev"
      : "app.rebots.mobile",
    config: { usesNonExemptEncryption: false },
  },
  android: {
    package: isDevelopment ? "app.rebots.mobile.dev" : "app.rebots.mobile",
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      monochromeImage: "./assets/images/adaptive-icon-monochrome.png",
      backgroundColor: "#ffde09",
    },
    // Push on Android goes through Firebase. Leave this out until the file exists.
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    [
      "expo-font",
      {
        // Named after their PostScript names: Android reads the file name, iOS the font itself.
        fonts: [
          "./assets/fonts/Geist-Regular.ttf",
          "./assets/fonts/Geist-Medium.ttf",
          "./assets/fonts/Geist-SemiBold.ttf",
          "./assets/fonts/Geist-Bold.ttf",
        ],
      },
    ],
    [
      "expo-splash-screen",
      {
        image: "./assets/images/splash-icon.png",
        imageWidth: 96,
        backgroundColor: PAPER,
        dark: {
          image: "./assets/images/splash-icon-dark.png",
          backgroundColor: NIGHT,
        },
      },
    ],
    [
      "expo-notifications",
      {
        icon: "./assets/images/notification-icon.png",
        color: "#fe7802",
        mode: isDevelopment ? "development" : "production",
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
