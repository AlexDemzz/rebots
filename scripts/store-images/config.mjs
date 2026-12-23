// What the store pages show: the devices, the screens captured on each, and the words above them.

/** Where the app finds the API while its screens are captured. */
export const PORT = 3100;

/** The review account signs in with a fixed code, so no email is sent. */
export const ACCOUNT = { email: "sam@rebots.test", code: "424242" };

/**
 * The screens, in the order of a visit. `lines` is the headline, each line at `scale` times the
 * poster's font size. It is centered, unlike on the site. `open` is the ask to open first.
 */
export const SCENES = {
  layout: {
    ground: "yellow",
    lines: ["A pile", { text: "or a list.", scale: 0.8 }],
  },
  pile: {
    ground: "yellow",
    lines: ["Your bots", { text: "have questions.", scale: 0.74 }],
  },
  swipe: {
    ground: "paper",
    lines: [
      { text: "Swipe.", scale: 1.1 },
      { text: "Answered.", scale: 0.9 },
    ],
  },
  list: {
    ground: "yellow",
    lines: [{ text: "Every bot.", scale: 0.8 }, "One inbox."],
  },
  ask: {
    ground: "paper",
    lines: ["See why,", { text: "then decide.", scale: 0.8 }],
    open: "Publish the comparison post?",
  },
  // A tablet shows the inbox and never the pile: the list stays beside the open question.
  split: {
    ground: "yellow",
    lines: ["Every bot. One inbox."],
    open: "Publish the comparison post?",
  },
  answers: {
    ground: "paper",
    lines: ["Settled in one tap."],
    open: "How should we settle order 1042?",
  },
};

const APPLE = "apps/mobile/fastlane/screenshots/en-US";
const GOOGLE =
  "apps/mobile/fastlane/metadata/android/en-US/images/phoneScreenshots";

/**
 * `scenes` is also the order on the store page. `poster` is the size the store asks for, and
 * `screen` the width the captured screen takes on it. `corner` is the radius of the screen's
 * corners, as a part of its width. `preview` is the video
 * the App Store plays before the images.
 */
export const DEVICES = {
  iphone: {
    platform: "ios",
    simulator: "Rebots Store iPhone",
    type: "iPhone-17-Pro-Max",
    scenes: ["pile", "swipe", "list", "ask", "layout"],
    swipe: { from: [190, 470], to: [325, 452] },
    folder: APPLE,
    poster: { width: 1320, height: 2868, font: 236, screen: 980 },
    corner: 0.135,
    island: true,
    preview: {
      width: 886,
      height: 1920,
      font: 186,
      out: "apps/mobile/store-preview/iphone.mp4",
      // The width of the screen in points, which the gestures are in.
      points: 440,
      // What each clip shows, in the order devices.mjs does it: how long the app stands still
      // before a gesture, and at the end, in seconds.
      clips: [
        {
          name: "pile",
          lines: [
            { text: "Your", scale: 1.5 },
            { text: "bots have", scale: 1.05 },
            "questions.",
          ],
          gestures: [
            { wait: 1.5, swipe: { from: [190, 470], to: [325, 452] } },
            { wait: 0.55, tap: [325, 838] },
            { wait: 0.4, swipe: { from: [190, 470], to: [325, 452] } },
          ],
          rest: 0.35,
        },
        {
          name: "list",
          lines: [
            { text: "Every bot.", scale: 1.05 },
            { text: "One", scale: 1.6 },
            { text: "inbox.", scale: 1.75 },
          ],
          gestures: [
            { wait: 1.1, tap: [170, 568] },
            { wait: 1.2, tap: [110, 799] },
          ],
          rest: 0.6,
        },
      ],
    },
  },
  ipad: {
    platform: "ios",
    simulator: "Rebots Store iPad",
    type: "iPad-Pro-13-inch-M5-12GB",
    landscape: true,
    scenes: ["split", "answers"],
    folder: APPLE,
    poster: { width: 2752, height: 2064, font: 212, screen: 2030 },
    corner: 0.018,
  },
  android: {
    platform: "android",
    avd: "Rebots",
    size: { width: 1080, height: 2160, density: 380 },
    scenes: ["pile", "swipe", "list", "ask", "layout"],
    swipe: { from: [470, 1050], to: [800, 1010] },
    folder: GOOGLE,
    // Google Play takes 9:16.
    poster: { width: 1440, height: 2560, font: 226, screen: 930 },
    corner: 0.07,
  },
};
