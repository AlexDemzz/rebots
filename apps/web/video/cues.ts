import film from "./cues.json";
import phone from "./cues.phone.json";
import short from "./cues.short.json";

const cut = new URLSearchParams(location.search).get("cut");

/**
 * Every time in the film. ?cut=short is the cut without the robot out of breath: a
 * squeegee pulls the wheel over the inbox instead, and the rest comes sooner.
 * ?cut=phone is that one with the iPhone app in it, for when the apps can be downloaded.
 */
const cues: typeof film = {
  ...film,
  ...(cut === "short" || cut === "phone" ? short : null),
  ...(cut === "phone" ? phone : null),
};

/** When the squeegee crosses the frame, in the cuts that have one. */
export const SWEEP = cut === "short" || cut === "phone" ? short.sweep : null;

/** The scene of the iPhone app, in the cut that has one. */
export const PHONE = cut === "phone" ? phone.phone : null;

export default cues;
