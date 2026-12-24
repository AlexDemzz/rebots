import type { ExpoConfig } from "expo/config";

// The development build installs beside the released app. The server only trusts its scheme when it
// runs on the developer's own machine (packages/auth/src/index.ts).
const isDevelopment = process.env.APP_VARIANT === "development";

// Public identifiers: a token made for one of them is only good for its own app.
const GOOGLE = "391025566675";
const GOOGLE_WEB_CLIENT = `${GOOGLE}-c64dfsjtchqake2taml4kv94iuecl5ea`;
const GOOGLE_IOS_CLIENT = isDevelopment
  ? `${GOOGLE}-mg4658n4sacsa4lbd72q5necgsdnu578`
  : `${GOOGLE}-ucf0hftkuvj4rka1casdbbrs6l76981t`;
const GOOGLE_DOMAIN = "apps.googleusercontent.com";

// What the app reports once its owner allows it (src/analytics), for Apple's privacy report.
const collected = (type: string, purpose: string) => ({
  NSPrivacyCollectedDataType: `NSPrivacyCollectedDataType${type}`,
  NSPrivacyCollectedDataTypeLinked: true,
  NSPrivacyCollectedDataTypeTracking: false,
  NSPrivacyCollectedDataTypePurposes: [
    `NSPrivacyCollectedDataTypePurpose${purpose}`,
  ],
});

const PAPER = "#f9f7ee";
const NIGHT = "#0f0f0f";

const config: ExpoConfig = {
  name: isDevelopment ? "Re:bots Dev" : "Re:bots",
  owner: "rebots",
  slug: "rebots",
  version: "0.1.0",
  scheme: isDevelopment ? "rebots-dev" : "rebots",
  platforms: ["ios", "android"],
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "./assets/images/icon.png",
  ios: {
    supportsTablet: true,
    bundleIdentifier: isDevelopment
      ? "app.rebots.mobile.dev"
      : "app.rebots.mobile",
    usesAppleSignIn: true,
    config: { usesNonExemptEncryption: false },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyCollectedDataTypes: [
        collected("ProductInteraction", "Analytics"),
        collected("OtherUsageData", "Analytics"),
        collected("CrashData", "AppFunctionality"),
        collected("OtherDiagnosticData", "AppFunctionality"),
      ],
    },
  },
  android: {
    package: isDevelopment ? "app.rebots.mobile.dev" : "app.rebots.mobile",
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      monochromeImage: "./assets/images/adaptive-icon-monochrome.png",
      backgroundColor: "#ffde09",
    },
    // Push on Android goes through Firebase, project rebots-app. The file has both variants.
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON,
  },
  extra: {
    // Expo sends the pushes: it holds the Apple key and the Firebase account of this project.
    eas: { projectId: "6e03196f-0057-42a0-adf1-9ade3ff6eb9e" },
    googleWebClientId: `${GOOGLE_WEB_CLIENT}.${GOOGLE_DOMAIN}`,
    googleIosClientId: `${GOOGLE_IOS_CLIENT}.${GOOGLE_DOMAIN}`,
  },
  plugins: [
    "expo-router",
    "expo-apple-authentication",
    "./plugins/with-plain-text-fields.mjs",
    "./plugins/with-upright-phones.mjs",
    [
      "@react-native-google-signin/google-signin",
      { iosUrlScheme: `com.googleusercontent.apps.${GOOGLE_IOS_CLIENT}` },
    ],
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
    "./plugins/with-notification-launch.mjs",
    // Sends the source maps of a build to PostHog, so that its error reports name a file and a
    // line. Only where the key for it is set, which is a variable of the builds on Expo's servers.
    ...(process.env.HOG_PERSONAL_API_KEY ? ["posthog-react-native/expo"] : []),
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
};

export default config;
