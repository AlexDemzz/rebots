# Stop-motion loop

A **stop-motion loop** is an illustration played as a short cycle of drawn frames, held 130 to 350 ms each, that runs on its own forever. Its frames are **edits** of one master: the master is redrawn with one change per frame, then each frame is **composed by zone** so everything the frame leaves alone keeps the master's exact pixels.

The worked example is step 3 of "How it works": the master `one-key`, its edits in `apps/web/illustrations/one-key-parts/`, the frame list in `apps/web/src/components/landing/one-key-motion.ts`, the zones and the `motion` task in `scripts/brand-assets.mjs`, the player in `stop-motion-scene.tsx` and the figure in `one-key-figure.tsx`. Read them before you start; a new loop follows the same shape.

## Steps

1. **Storyboard the cycle** as a list of moments, in order, 12 to 16 of them. Done when the list passes every rule:
   - One frame of the cycle is the master itself: it is the still that paints first, the poster and the reduced-motion image.
   - The last moment leads into the first like any other step, so the **seam** is one more frame change.
   - A travelling object (a ticket, a bulge) is on screen in every frame between where it appears and where it lands somewhere visible (a pocket, a hand).
   - The character receiving it acts in every frame of that stretch: it reaches before the object arrives, catches, reacts.

   To see a whole story drawn before paying for each frame, ask for a one-shot **sprite sheet** (below) and read it as a storyboard.

2. **Generate one edit per moment** from the master, never from another edit, all in parallel:

   ```sh
   python3 -I .agents/skills/rebots-illustration/scripts/generate.py <slug>-parts/<moment> "<the one change>" --edit <slug> --master-only
   ```

   Write the change as the poses now drawn ("the right robot holds the ticket against its chest, knees bent"). Repeat word for word, in every prompt, what must stay absent ("The orange nozzle is empty, with no ticket and no puff of smoke.", "There is exactly one ticket in the picture."). Generate two variants of the risky poses: falls, catches, anything in mid-air. Done when every moment has one kept edit that is on-model, transparent, and shows its change in the place the storyboard put it. The model's sense of "lower" or "further left" is loose, so check the position on a gridded crop.

3. **Compose by zone.** In `scripts/brand-assets.mjs`, cut the scene into polygon zones that tile it completely, each cut crossing bare paper or one simple object. For every frame, list the zones it takes from an edit; every other zone comes from the master. Done when an unchanged zone is pixel-identical across all frames (`magick compare -metric AE` reads 0), and the seams between zones are invisible at 2x. A light **boil**, a line wobbling a few pixels inside a moving zone, is on-style for stop motion and the owner accepts it; a prop that shifts or changes size between frames is not. A frame is the sum of each source drawing through its zone's mask, blurred 3 px, never one zone stacked on another: stacking lets the master show through along the cuts as a pale line. Take a shared object (the empty nozzle) from one single source in every frame so it never shimmers.

4. **Time and pack.** Give each moment its hold in the frame-list module: about 140 to 200 ms for action, up to 350 ms for anticipation. Every hold is a beat of the action: the loop never stops on a frame, and the still frame is held as briefly as the rest. Then run `node scripts/brand-assets.mjs motion`. Done when the strip is one row at 2x the display width, under WebP's 16383 px, and under about 900 KB (lower the WebP quality before dropping a frame).

5. **Play it** with `StopMotionScene`. The behaviour the owner set:
   - It loops while in view, pauses off-screen and in a hidden tab, and resumes where it stopped. No pause button.
   - Interaction sits on top of the loop: a click, a tap or the figure's key jumps to the action frame, and the loop carries on from there. A fine-pointer hover speeds it up with `updatePlaybackRate`, never restarting it.
   - With reduced motion it never loops: a press shows the action frame, release shows the still.
   - The still paints first; the strip is fetched a screen ahead and decoded before it shows.

6. **Watch it.** Record the section in a real browser at 1440x900 and 375x812: a stretch with no input covering at least two cycles, then hover and presses. Done when you have looked at the frames around the seam and along the travelling object's path, and can say for every frame where the object is and what the receiving character does. Show the owner the video only after that.

## One-shot sprite sheets

GPT Image 2.6 draws a whole cycle in one image when asked for "a single animation sprite sheet for a seamless looping GIF. Exactly 6 sequential frames arranged in a precise 3-column by 2-row grid … Every panel has identical dimensions", the master attached, the moments listed frame by frame. Characters stay on-model and the story reads well.

Tested on `one-key` (December 2026), it fails as the final frames: the cells are 512 px where the scene is served at 960; props that should stay put are redrawn in every cell, and the keycap moved about 25 px between cells, far past a light boil; and asked-for details drop out (the key never went down). Use it for step 1, the storyboard; build the frames with steps 2 and 3.
