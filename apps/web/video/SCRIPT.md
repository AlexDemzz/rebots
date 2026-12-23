# Launch film

42 seconds, 1920×1080, 60 fps, 120 BPM. It reads without sound: every idea is one headline and one picture. The inbox is the landing's own `PreviewWindow` on its sample questions, not a mock-up.

| Time | On screen | Headline | Sound |
| --- | --- | --- | --- |
| 0:00 | A crowd of robots demonstrates: a question on every sign, each hopping to its own beat | **Your bots have questions.** | The song starts on the first frame |
| 0:02.5 | 18 tickets land until they bury the headline | **Lots of them.** | A slap per ticket |
| 0:05 | Questions push each other up like in a chat; a robot stamps a few, they come faster, it is swept away. All of it falls, and one ticket is left | **You answer a few. You forget the rest.** | A stamp per answer, a slap per question, and the record stops |
| 0:09.5 | The two drops of the colon join, the name opens around them | One inbox for everything they ask. | The break: the bass is out |
| 0:11.5 | The name shrinks into the sidebar of the real inbox. The refund that was forgotten is on top |  | The bass is back |
| 0:13.5 | Close on that question, its order and its answers | **One question at a time.** |  |
| 0:15.5 | The giant key goes down; then four more answers, faster and faster | **Answer with 1 key.** | Every press on the beat |
| 0:20 | A reply is typed and sent | **Or just say it.** | The band goes behind the wall, the keys stay |
| 0:22 | "Send" is pressed: the button swells until the frame is yellow, and the camera backs away from what is now the giant key. A robot, bent over it, catches its breath, then its legs give way |  | A whoosh out, one back, and the band stops: nothing but breathing, and a thud |
| 0:25.5 | A wheel of agent names, already turning, speeds up into one blur and stops dead; a demonstrator of the first scene hops with "Yes!" on its sign | **Straight back to… the bot that asked.** | A click per name, a whir, a thud |
| 0:29.5 | Night: a hammock, a deadline running out, the default stamped on | **Away? They still get an answer.** Your default applies on time. | Another break, tick, tock; the band is back on the stamp |
| 0:33.5 | The switchboard; then the stamp robot stamps every agent's name on the page, faster and faster, over the headline too | **Plugs into any agent** that speaks MCP. | A thud per stamp, on the beat, then a volley |
| 0:36.5 | The headline alone, then the robot flies across on its ticket and sweeps it away | **Don't leave your bots on read.** | A long whoosh |
| 0:39 | It leaves the colon behind; the name opens around it and the robot lands on top | rebots.app. macOS, Windows, Linux and any browser. iOS and Android coming soon. | The song's own last hit |

A shot with one idea is centred. Only the shots that set words against a scene are split in two.

The demonstration is drawn for the film: `apps/web/illustrations/video/plain.png` and the poses in `protest/`, made with the `rebots-illustration` skill. The signs are blank; `protest.tsx` writes the questions.

## What it takes from others

- **Buzz** (Block, 44 s): brand color at both ends, one unhurried product shot between them. It has no caption and no sound, so it never says why. We say why first.
- **Notion** ("One shared brain", 36 s): a sentence, then the proof, and again.
- **Figma** (Motion, 68 s): a new flat of color per idea, interface cropped until it fills the frame.
- **Linear** (Loops, 40 s): one shape carries the whole film and turns into the logo. Ours is the ticket, then the colon.
- **Okara**: no logo at the start, the hook in the first second.

## Make it

```sh
uvx --with numpy --with scipy python apps/web/video/soundtrack.py
node apps/web/video/render.mjs            # out/rebots-launch.mp4
node apps/web/video/render.mjs 12.5 23    # stills at these seconds
```

The short cut, 39.5 seconds, leaves out the swelling button and the robot out of breath. When "Send" is pressed, a giant screen-printing squeegee crosses the frame with a robot hanging on to it, scrapes the inbox off and leaves the wheel printed behind it (`squeegee.tsx`).

```sh
uvx --with numpy --with scipy python apps/web/video/soundtrack.py short
node apps/web/video/render.mjs --cut short    # out/rebots-launch-short.mp4
```

The phone cut, 43.5 seconds, is the short one with the iPhone app in it, and an end card that lists iOS and Android like the other systems. Post it once the apps can be downloaded.

```sh
uvx --with numpy --with scipy python apps/web/video/soundtrack.py phone
node apps/web/video/render.mjs --cut phone    # out/rebots-launch-phone.mp4
```

Its scene comes between the wheel and the night, at 0:27: the app's pile of cards on a phone. A gloved finger swipes three questions to the right, the suggested answer is stamped on each, and the pile ends on "All clear". **On your phone, just swipe.** The app is redrawn in `phone.tsx` from `apps/mobile/src/deck`: same sizes, same swipe, same words.

The upright cut, 29.5 seconds in 886×1920 and 30 fps, is the App Store's preview.

```sh
pnpm store:images iphone                      # from the last filmed clips
node apps/web/video/render.mjs --cut mobile   # out/rebots-launch-mobile.mp4
```

It keeps the script and draws every scene again for a phone, in `mobile.tsx`. The app in it is the real one: `scripts/store-images` films it in the simulator and lays the frames in `out/clips`, and `mobile-phone.tsx` plays each gesture on its beat, on an iPhone, under the glove. The swipe takes the place of the key, and nothing is typed. Its times are all in `cues.mobile.json`.

`cues.json` holds every time, for the picture and the sound alike: move a cue, run both. `cues.short.json` holds the times that differ in the short cut, and `cues.phone.json` those that differ again in the phone cut, so a cue moved after 0:25 has to be moved there too. It needs Chromium, ffmpeg and uv. `FILM_PORT` moves its server off port 3055 when another one holds it. `out/effects.wav` is the sound without the music.

## Music

"Fork and Spoon" by Kevin MacLeod (incompetech.com), licensed under [Creative Commons: By Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). It may be used in an ad, as long as the credit is given. The end card gives it in small print, so it goes wherever the film goes:

> Music: “Fork and Spoon” by Kevin MacLeod (incompetech.com), CC BY 4.0, edited
