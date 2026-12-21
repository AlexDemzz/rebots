/**
 * Step 3 of "How it works" as a stop-motion loop. It starts on the drawing itself,
 * one-key.webp: the ticket pops out of the nozzle. The ticket then flutters down into the
 * hands of the robot that asked, who catches it, hops and tucks it into its chest pocket,
 * while the other robot steps back from the key. That robot lifts its hands again and
 * presses the key, a bulge runs up the tube, through the loop and to the nozzle, and the
 * next ticket pops out where the loop began.
 *
 * `node scripts/brand-assets.mjs motion` draws the frames from the edits of the master in
 * apps/web/illustrations/one-key-parts/ and packs them side by side into the strip, in
 * this order.
 */
export const ONE_KEY_FRAMES = [
  // The drawing: the poster and the still. The loop never pauses, here or anywhere.
  { name: "pop", hold: 200 },
  { name: "fall-1", hold: 160 },
  { name: "fall-2", hold: 160 },
  { name: "catch", hold: 200 },
  { name: "hop-up", hold: 180 },
  { name: "hop-down", hold: 160 },
  { name: "tuck-1", hold: 200 },
  { name: "tuck-2", hold: 300 },
  { name: "ready", hold: 340 },
  { name: "press", hold: 260 },
  { name: "bulge-start", hold: 160 },
  { name: "bulge-climb", hold: 140 },
  { name: "bulge-loop", hold: 140 },
  { name: "bulge-end", hold: 180 },
] as const;

export const ONE_KEY_HOLDS = ONE_KEY_FRAMES.map((frame) => frame.hold);

/** The frame a press jumps to: the key is down. */
export const ONE_KEY_PRESSED = ONE_KEY_FRAMES.findIndex(
  (frame) => frame.name === "press"
);

/** One frame of the strip is twice the 30rem the scene is drawn at. */
export const ONE_KEY_FRAME_WIDTH = 960;

export const ONE_KEY_STRIP = "/illustrations/one-key-motion.webp";
