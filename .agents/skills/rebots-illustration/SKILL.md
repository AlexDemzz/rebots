---
name: rebots-illustration
description: Riso illustrations for Re:bots, scenes and spot icons cut out on a transparent background, and stop-motion loops made from them. Use when a page, post or asset needs a new illustration or icon, an existing one must be regenerated in the brand style, or one must be animated.
---

# Re:bots illustration

A Re:bots illustration is a **riso cutout**: a risograph halftone drawing with a transparent background, placed on the page's paper or yellow. The one exception is the full-bleed picture. `scripts/generate.py` owns the style, the cast and the framing, so you write only the subject.

Four shapes:

- A **scene** tells a moment: characters doing something on a **set**, the place and props of that one scene (a desk under a lamp, a conveyor belt, a launch pad).
- A **spot icon** is one object alone, sized for a list item or a heading (`--icon`).
- A **full-bleed picture** has its own sky, ground and background and fills a whole panel, edge to edge (`--full-bleed --size 1600x2000`), for a `SplitScreen` page such as sign-in. Describe the background too, and add its slug to `SERVED_WIDTHS` at 800.
- A **stop-motion loop** plays an existing scene as a cycle of drawn frames. To make one, follow [STOP-MOTION.md](STOP-MOTION.md) instead of the steps below.

## Steps

1. **Look at what exists.** Open the images in `apps/web/public/illustrations/` and note each scene's set. Done when you can name the set of every existing scene.
2. **Write the subject**: one or two sentences, left to right, with the composition (wide or centred, where the empty space goes).
   - A scene gets a set of its own, unlike every set from step 1.
   - Bring in a cast member by writing its exact word: `robot`, `mailbox`, `ticket`, `keycap`. The script sends the look of each word it finds and nothing else, so a scene with only a robot and a cactus shows only a robot and a cactus.
   - An icon describes its one object in full ("a white paper ticket with dotted grey lines and one orange dot"), since icons get no cast.
3. **Generate** from the repo root, with `OPENAI_API_KEY` exported:
   ```sh
   python3 -I .agents/skills/rebots-illustration/scripts/generate.py <slug> "<subject>" [--icon | --full-bleed]
   ```
   About 45 seconds each; run several in parallel. `--help` lists the size options. To change one thing in an existing illustration and keep the rest as drawn (a second pose, a pressed key), add `--edit <slug>`: the subject is then that one change, and the master of `<slug>` is sent along as the reference. `--master-only` skips the served WebP, for a drawing that is only a source for other assets; a slug may hold a folder, as in `one-key-parts/press`.
4. **Review the sheet** the script prints (the cutout on paper and on yellow). Done when every check holds; regenerate on a failure, and rewrite the subject only when the same failure comes back:
   - the background is transparent on both halves and the script printed no warning, or, for a full-bleed picture, the scene reaches all four edges;
   - colours and shading match `STYLE` at the top of the script: dots and dither, flat inks;
   - every cast member present was named in the subject, and each matches its look in `CAST`;
   - the set is unlike every set from step 1;
   - lettering appears only where the subject asked for it.
5. **Use it** from `apps/web` as `/illustrations/<slug>.webp`, with `width`, `height` and alt text that says what happens. A scene that stands alone renders at 240px wide or more; a spot icon fills a 96 by 64px box or larger. A single figure attached to a drawn object, such as the robot stamping a ticket in `torn-asks.tsx`, can be smaller. For anything the size of a UI icon, use the flat `Mark`.

## Files

| Path | Role |
| --- | --- |
| `apps/web/illustrations/<slug>.png` | Master at full resolution, not served. Source for OG images and print. |
| `apps/web/public/illustrations/<slug>.webp` | Served copy: 1200px wide for a scene; for an icon, cropped to its ink and fit in 320px, so render it in a fixed box with `object-contain` (see `dependable.tsx`). |
| `apps/web/illustrations/<slug>-parts/<moment>.png` | The edits a stop-motion loop is composed from, not served. Keep them: the strip is rebuilt from them. |
| `apps/web/illustrations/<slug>-parts/<layer>.png` | For a drawing CSS animates (`refused-bundle`), its cut-out layers, on the master's frame, not served. Each is served on its own as a WebP. After redrawing the master, cut them again. |
| `apps/web/public/illustrations/<slug>-motion.webp` | A stop-motion loop's strip, one row of frames, built by `node scripts/brand-assets.mjs motion`. |
| `apps/web/public/illustrations/<slug>-<width>.webp` | Narrower copies for `srcset`, for the slugs listed in `SERVED_WIDTHS` of `scripts/brand-assets.mjs`. After regenerating one of those, run `node scripts/brand-assets.mjs sizes`, and `og` too for `hero-scene`. |

## The API key

The script reads `OPENAI_API_KEY` from the environment and never prints it. The owner keeps a key in the Railway project `kwern`, service `api`. From a directory linked to it (`railway link -p kwern -e production`):

```sh
export OPENAI_API_KEY="$(railway variables -s api -e production --json | python3 -c 'import json,sys; print(json.load(sys.stdin)["OPENAI_API_KEY"])')"
```

On omarchy a copy sits in `~/.config/rebots/openai-api-key` (mode 600): pass it inline as `OPENAI_API_KEY="$(cat ~/.config/rebots/openai-api-key)" python3 -I …`.

## Changing the style

`STYLE`, `CAST`, `ICON` and `CUTOUT` at the top of `scripts/generate.py` are the single source of truth for the illustration style. Phrase them as what to draw: the image model treats a named thing as a request, even inside "no …" (a "no robot unless named" once brought robots into every icon). Change them there, then regenerate every illustration so the set stays consistent.
