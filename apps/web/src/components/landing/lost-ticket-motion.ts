import { defineLoop, frameNamed } from "./stop-motion-loop.ts";

/**
 * The origin story's rooftop as a stop-motion loop: the robot tries to catch the ticket
 * that blew off the line, in vain. It starts on the drawing itself, lost-ticket.webp: the
 * robot reaches on tiptoe and the ticket flutters away above the antenna. The robot drops
 * back on its heels, the ticket drifts down within reach, the robot crouches, hops and
 * almost touches it, and the ticket flips away. It lands, crouches low and leaps high
 * past the line; the ticket darts off to the far left, drifts back over the roof while the
 * robot lands and looks up, and the robot hops for it once more, back where the loop
 * began. The ticket is in the sky in every frame, on its own path.
 *
 * `node scripts/brand-assets.mjs motion:lost-ticket` draws the frames from the edits of
 * the master in apps/web/illustrations/lost-ticket-parts/ and packs them into the sheet,
 * in this order.
 */
export const LOST_TICKET_LOOP = defineLoop({
  /** One frame is twice the 26rem the scene is drawn at. */
  frameWidth: 832,
  sheet: "/illustrations/lost-ticket-motion.webp",
  frames: [
    // The drawing: the poster and the still.
    { name: "reach", hold: 200 },
    { name: "heels-down", hold: 200 },
    { name: "crouch", hold: 220 },
    { name: "hop", hold: 160 },
    { name: "near", hold: 200 },
    { name: "drop", hold: 160 },
    { name: "land", hold: 180 },
    { name: "crouch-low", hold: 260 },
    { name: "leap", hold: 160 },
    { name: "leap-top", hold: 200 },
    { name: "grasp", hold: 160 },
    { name: "fall", hold: 160 },
    { name: "land-again", hold: 180 },
    { name: "sulk", hold: 240 },
    { name: "hop-again", hold: 180 },
  ],
});

/** The frame a press jumps to: the robot's big leap. */
export const LOST_TICKET_LEAP = frameNamed(LOST_TICKET_LOOP, "leap");
