import { defineLoop, frameNamed } from "./stop-motion-loop.ts";

/**
 * Step 1 of "How it works" as a stop-motion loop. It starts on the drawing itself,
 * plug-in.webp: the tall robot pushes its plug into the switchboard. Its socket lights up
 * with a spark. The middle robot winds up and throws its plug in a high arc into the top
 * row, then the small robot, on tiptoe, throws its own into the second row. The tall robot
 * flicks a switch on the console, the three plugs pop out, the cables spring back to the
 * robots, who catch their plugs, and the tall robot pushes its plug in again.
 *
 * `node scripts/brand-assets.mjs motion:plug-in` draws the frames from the edits of the
 * master in apps/web/illustrations/plug-in-parts/ and packs them into the sheet, in this
 * order.
 */
export const PLUG_IN_LOOP = defineLoop({
  /** One frame is twice the 30rem the scene is drawn at. */
  frameWidth: 960,
  sheet: "/illustrations/plug-in-motion.webp",
  frames: [
    // The drawing: the poster and the still. The loop never pauses, here or anywhere.
    { name: "push", hold: 200 },
    { name: "spark", hold: 200 },
    { name: "middle-winds-up", hold: 240 },
    { name: "middle-throws", hold: 140 },
    { name: "middle-arrives", hold: 140 },
    { name: "middle-lands", hold: 200 },
    { name: "small-winds-up", hold: 240 },
    { name: "small-throws", hold: 140 },
    { name: "small-arrives", hold: 140 },
    { name: "small-lands", hold: 220 },
    { name: "flick", hold: 240 },
    { name: "pop", hold: 160 },
    { name: "spring-back", hold: 160 },
    { name: "reach", hold: 160 },
    { name: "catch", hold: 220 },
  ],
});

/** The frame a press jumps to: the plug goes in and its socket lights up. */
export const PLUG_IN_PLUGGED = frameNamed(PLUG_IN_LOOP, "spark");
