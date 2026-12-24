import * as SplashScreen from "expo-splash-screen";

import { defer } from "./defer";

const LONGEST_MS = 4000;

let hidden = false;
const drawn = defer<null>();

/** Settles once the first screen is there and the app has nothing more urgent to do. */
export const firstScreen = drawn.promise;

/** Called by whichever first screen has something to show. Later calls do nothing. */
export const hideSplash = () => {
  if (!hidden) {
    hidden = true;
    // React is done before the system has drawn the page. The second frame comes after it.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        SplashScreen.hide();
        requestIdleCallback(() => drawn.resolve(null), { timeout: 3000 });
      });
    });
  }
};

// Whatever happens to the network or the cache, the app shows itself. Earlier than this, a slow
// launch would show a blank page.
setTimeout(hideSplash, LONGEST_MS);
