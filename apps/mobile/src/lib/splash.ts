import * as SplashScreen from "expo-splash-screen";

const LONGEST_MS = 1500;

let hidden = false;

/** Called by whichever first screen has something to show. Later calls do nothing. */
export const hideSplash = () => {
  if (!hidden) {
    hidden = true;
    SplashScreen.hide();
  }
};

// Whatever happens to the network or the cache, the app shows itself.
setTimeout(hideSplash, LONGEST_MS);
