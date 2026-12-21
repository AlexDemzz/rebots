import { defineLoop, frameNamed } from "./stop-motion-loop.ts";

/**
 * The robot of the download band as a stop-motion loop. It starts on the drawing itself,
 * accent-bot.webp. The robot rides its ticket up and down, once a cycle, while both ends of
 * the ticket rock in the wind and its antenna wobbles. It waves twice, then once big with
 * its arm high, and the motion lines flick with every wave.
 *
 * `node scripts/brand-assets.mjs motion:accent-bot` draws the frames from the edits of the
 * master in apps/web/illustrations/accent-bot-parts/ and packs them into the sheet, in
 * this order.
 */
export const ACCENT_BOT_LOOP = defineLoop({
  /** One frame is twice the 22rem the robot is drawn at. */
  frameWidth: 704,
  sheet: "/illustrations/accent-bot-motion.webp",
  frames: [
    // The drawing: the poster and the still.
    { name: "ride", hold: 160 },
    { name: "out-1", hold: 160 },
    { name: "out-2", hold: 160 },
    { name: "back-1", hold: 160 },
    { name: "in-1", hold: 160 },
    { name: "in-2", hold: 160 },
    { name: "back-2", hold: 160 },
    { name: "big-1", hold: 160 },
    { name: "big-2", hold: 200 },
    { name: "big-3", hold: 160 },
    { name: "back-3", hold: 160 },
    { name: "in-3", hold: 160 },
  ],
});

/** The frame a press jumps to: the big wave. */
export const ACCENT_BOT_WAVING = frameNamed(ACCENT_BOT_LOOP, "big-1");
