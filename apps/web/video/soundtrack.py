"""The film's sound: "Fork and Spoon" cut to the picture, and effects synthesised from cues.json.

    uvx --with numpy --with scipy python apps/web/video/soundtrack.py [short | phone | mobile]

Writes out/soundtrack.wav, and out/effects.wav without the music. "short" is the cut of
cues.short.json, "phone" the same with the iPhone app, and "mobile" the upright film of
cues.mobile.json. Their names end in -short, -phone and -mobile.

"Fork and Spoon" by Kevin MacLeod (incompetech.com), licensed under Creative Commons:
By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/. Cut, filtered and mixed here.
"""

import json
import subprocess
import sys
import urllib.request
from pathlib import Path

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 48_000
HERE = Path(__file__).parent
CUES = json.loads((HERE / "cues.json").read_text())
CUT = sys.argv[1] if len(sys.argv) > 1 else None
SUFFIX = f"-{CUT}" if CUT else ""
CUTS = {None: [], "short": ["short"], "phone": ["short", "phone"], "mobile": ["mobile"]}
for name in CUTS[CUT]:
    CUES |= json.loads((HERE / f"cues.{name}.json").read_text())
if CUT == "mobile":
    # The iPhone stands where the desktop inbox does in the wide film, and nothing is typed.
    listed, piled = CUES["list"], CUES["pile"]
    CUES["demo"] = {
        "start": listed["start"],
        "read": listed["close"][0],
        "say": piled["start"],
        "answers": listed["hits"],
        "send": CUES["sweep"]["start"],
    }
    CUES["phone"] = {"start": piled["start"], "swipes": [at + 0.2 for at in piled["hits"]]}
SWEEP, PHONE = CUES.get("sweep"), CUES.get("phone")
LENGTH = int(CUES["duration"] * RATE)
rng = np.random.default_rng(4821)


def seconds(duration):
    return np.arange(int(duration * RATE)) / RATE


def band(sound, low=None, high=None, order=2):
    if low and high:
        sos = butter(order, [low, high], "bandpass", fs=RATE, output="sos")
    elif low:
        sos = butter(order, low, "highpass", fs=RATE, output="sos")
    else:
        sos = butter(order, high, "lowpass", fs=RATE, output="sos")
    return sosfilt(sos, sound)


def noise(duration):
    return rng.uniform(-1, 1, int(duration * RATE))


def sweep(start, end, duration, speed=30):
    t = seconds(duration)
    pitch = end + (start - end) * np.exp(-t * speed)
    return np.sin(2 * np.pi * np.cumsum(pitch) / RATE)


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


class Track:
    def __init__(self):
        self.sound = np.zeros((LENGTH, 2))

    def add(self, at, sound, gain=1.0, pan=0.0):
        start = round(at * RATE)
        sound = sound[: max(0, LENGTH - start)]
        left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        self.sound[start : start + len(sound), 0] += sound * gain * left * 1.414
        self.sound[start : start + len(sound), 1] += sound * gain * right * 1.414


def mallet(note, duration=0.6):
    t = seconds(duration)
    f = hz(note)
    return (
        np.sin(2 * np.pi * f * t) * np.exp(-t * 8)
        + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 26)
        + 0.12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 70)
    ) * np.minimum(1, t / 0.002)


# --- Effects ---


def slap(pitch=1.0):
    t = seconds(0.14)
    return band(noise(0.14), 500 * pitch, 3800 * pitch) * np.exp(-t * 48) * 1.6 + 0.6 * sweep(
        220 * pitch, 90, 0.14, 45
    ) * np.exp(-t * 35)


def thud():
    t = seconds(0.4)
    body = np.tanh(2.2 * sweep(130, 52, 0.4, 30) * np.exp(-t * 13))
    hit = slap(0.8)
    body[: len(hit)] += hit
    return body


def clack():
    down = band(noise(0.05), 1500, 7000) * np.exp(-seconds(0.05) * 130) * 2
    body = sweep(420, 190, 0.12, 60) * np.exp(-seconds(0.12) * 38)
    sound = np.zeros(int(0.2 * RATE))
    sound[: len(down)] += down
    sound[: len(body)] += body
    up = band(noise(0.04), 2500, 8000) * np.exp(-seconds(0.04) * 160) * 0.7
    start = int(0.085 * RATE)
    sound[start : start + len(up)] += up
    return sound


def tick():
    return band(noise(0.03), 2200, 7000) * np.exp(-seconds(0.03) * 190) * 1.6


def whoosh(duration=0.34, up=True):
    t = seconds(duration)
    shape = np.sin(np.pi * t / duration) ** 2
    dull = band(noise(duration)[: len(t)], 300, 1500)
    bright = band(noise(duration)[: len(t)], 1500, 7000)
    lean = t / duration if up else 1 - t / duration
    return (dull * (1 - lean) + bright * lean) * shape * 1.6


def plop(start=260, end=900):
    t = seconds(0.16)
    pitch = start + (end - start) * (t / 0.16) ** 1.6
    return np.sin(2 * np.pi * np.cumsum(pitch) / RATE) * np.exp(-t * 17) * np.minimum(1, t / 0.003)


def ring(duration):
    t = seconds(duration)
    hammer = (np.sin(2 * np.pi * 15 * t) > 0) * 0.7 + 0.3
    return (np.sin(2 * np.pi * 2093 * t) + 0.6 * np.sin(2 * np.pi * 2794 * t)) * hammer * 0.4


music, effects = Track(), Track()

# --- Music ---

SONG = HERE / "out" / "fork-and-spoon.mp3"
SONG_URL = "https://incompetech.com/music/royalty-free/mp3-royaltyfree/Fork%20and%20Spoon.mp3"
# Where its first beat falls. It holds 120 BPM to the end, so every cut stays on the film's beat.
FIRST_BEAT = 0.012


def load_song():
    if not SONG.exists():
        SONG.parent.mkdir(exist_ok=True)
        urllib.request.urlretrieve(SONG_URL, SONG)
    decoded = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", SONG, "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-"],
        check=True,
        capture_output=True,
    )
    return np.frombuffer(decoded.stdout, np.float32).reshape(-1, 2).astype(float)


song = load_song()


def cut(start, end, beat, muffled=False, gain=1.0):
    """Lays the song from its second `beat` under the film, from `start` to `end`."""
    source = round((beat + FIRST_BEAT) * RATE)
    piece = song[source : source + round((end - start) * RATE)] * gain
    if muffled:
        piece = np.stack([band(piece[:, side], high=420) for side in (0, 1)], axis=1)
    edge = np.ones(len(piece))
    ramp = int(0.006 * RATE)
    edge[:ramp] = np.linspace(0, 1, ramp)
    edge[-ramp:] = np.linspace(1, 0, ramp)
    at = round(start * RATE)
    music.sound[at : at + len(piece)] += (piece * edge[:, None])[: LENGTH - at]


def stop(at, beat, duration=0.45):
    """The record is stopped by hand: the song slows down to nothing."""
    t = seconds(duration)
    place = (beat + FIRST_BEAT + t - t**2 / (2 * duration)) * RATE
    fade = 1 - (t / duration) ** 2
    for side in (0, 1):
        slowed = np.interp(place, np.arange(len(song)), song[:, side]) * fade
        start = round(at * RATE)
        music.sound[start : start + len(t), side] += slowed


flood, lost, brand = CUES["flood"], CUES["lost"], CUES["brand"]
demo, back, away = CUES["demo"], CUES["back"], CUES["away"]
plug, end = CUES["plug"], CUES["end"]

# From the song's first bar. Too many questions: the record stops.
cut(0, lost["stop"], 0)
stop(lost["stop"], lost["stop"])
# The name comes in on the break, where the bass drops out; the bass is back with the inbox.
cut(brand["start"], demo["say"], 34)
cut(demo["say"], demo["send"], 34 + demo["say"] - brand["start"], muffled=True, gain=0.9)
stop(demo["send"], 34 + demo["send"] - brand["start"], 0.12)
# The loudest bars bring the answer back, and start over when the wheel stops.
cut(back["start"], back["stop"], 44, gain=0.8)
cut(back["stop"], away["start"], 46)
# Night, on another break: the band is back on the stamp.
cut(away["start"], away["stamp"] - 2, 163.5, muffled=True, gain=1.2)
cut(away["stamp"] - 2, end["start"], 164)
# Its own ending: the last hit lands a second before the film's end.
cut(end["start"], CUES["duration"], 191.5 - (CUES["duration"] - end["start"]))

for step, note in enumerate((67, 72, 76)):
    effects.add(brand["word"] - 0.25 + step * 0.125, mallet(note, 0.9), 0.2, -0.2 + step * 0.2)

# --- Effects, on the frames they belong to ---

for index, at in enumerate(CUES["flood"]["tickets"]):
    effects.add(at, slap(0.85 + index * 0.04), 0.42, np.sin(index * 2.4) * 0.7)
for index, at in enumerate(sorted(lost["arrivals"] + lost["piled"])):
    effects.add(at, slap(0.8 + index * 0.03), 0.3, 0.25 + np.sin(index * 2.4) * 0.3)
for _, at in lost["stamped"]:
    effects.add(at, thud(), 0.62, 0.45)
# Everything falls out of the frame, and one ticket drops back in.
effects.add(lost["stop"] + 0.05, whoosh(0.55, up=False), 0.4, 0.3)
effects.add(lost["stop"] + 0.5, slap(0.7), 0.6, 0.3)
fall = seconds(0.9)
effects.add(
    lost["stop"] + 0.35,
    np.sin(2 * np.pi * np.cumsum(620 * np.exp(-fall * 1.7) + 12 * np.sin(fall * 40)) / RATE)
    * np.exp(-fall * 2.4)
    * np.minimum(1, fall / 0.03),
    0.17,
    0.4,
)
effects.add(brand["join"], plop(900, 260), 0.5)
effects.add(demo["start"] - 0.2, whoosh(0.5), 0.34)
for at in (demo["read"] - 0.15, demo["say"] - 0.15):
    effects.add(at, whoosh(0.32), 0.3, -0.5)
for at in demo["answers"]:
    effects.add(at - 0.02, clack(), 0.62, -0.25)
    effects.add(at + 0.12, plop(420, 1150), 0.16, 0.2)
letters = 36
for index in range(letters if "typeFrom" in demo else 0):
    if index % 2 == 0 or index % 5 == 0:
        at = demo["typeFrom"] + (demo["typeTo"] - demo["typeFrom"]) * index / letters
        effects.add(at, tick(), 0.3 + 0.12 * rng.random(), 0.3)
effects.add(demo["send"], clack(), 0.5, 0.3)
if not SWEEP:
    effects.add(demo["send"] + 0.08, whoosh(0.42), 0.75, 0.2)
def breath(inward, duration):
    t = seconds(duration)
    shape = np.sin(np.pi * (t / duration) ** (1.5 if inward else 0.6)) ** 1.4
    air = noise(duration + 0.001)[: len(t)]
    # A small body: the air is high, and higher on the way in.
    low, high = (1300, 4200) if inward else (650, 2600)
    return band(air, low, high) * shape * 1.6


def squeegee(duration):
    """Rubber dragged over wet ink: a hiss that chatters, and a squeak that climbs."""
    t = seconds(duration)
    shape = np.sin(np.pi * t / duration) ** 0.7
    chatter = 0.65 + 0.35 * np.sin(2 * np.pi * np.cumsum(34 + 30 * t / duration) / RATE)
    hiss = band(noise(duration + 0.001)[: len(t)], 700, 5200) * chatter
    pitch = 620 + 520 * (t / duration) ** 1.5 + 26 * np.sin(2 * np.pi * 17 * t)
    squeak = np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(pitch) / RATE)) * chatter
    return (hiss + 0.16 * squeak * np.sin(np.pi * t / duration) ** 3) * shape


if SWEEP:
    crossing = squeegee(SWEEP["end"] - SWEEP["start"])
    # It crosses from the right to the left.
    lean = np.linspace(0, 1, len(crossing))
    effects.add(SWEEP["start"], crossing * (1 - lean), 0.75, 0.7)
    effects.add(SWEEP["start"], crossing * lean, 0.75, -0.7)
    effects.add(SWEEP["start"], slap(0.7), 0.5, 0.6)
else:
    effects.add(CUES["breath"]["start"], whoosh(0.7, up=False), 0.6)
    # The band has stopped: nothing but someone out of breath.
    for (inward, at), after in zip(CUES["breath"]["breaths"], CUES["breath"]["breaths"][1:] + [None]):
        if at > CUES["breath"]["start"]:
            until = after[1] if after else CUES["breath"]["flop"] - 0.25
            effects.add(at, breath(inward, until - at), 0.34, -0.1)
    effects.add(CUES["breath"]["flop"] - 0.25, plop(700, 300), 0.22)
    effects.add(CUES["breath"]["flop"], thud(), 0.62)
    effects.add(CUES["breath"]["flop"] + 0.12, breath(0, 0.5), 0.3, -0.1)
for index, at in enumerate((away["second"], *away["ticks"][1:], away["stamp"])):
    if index < 3:
        for half in (0, 0.25):
            effects.add(at + half, tick(), 0.75, 0.6 if half else 0.4)
effects.add(away["stamp"], thud(), 0.75, 0.4)
effects.add(away["stamp"], ring(0.7) * np.exp(-seconds(0.7) * 3), 0.16, 0.6)
# The stamps: each a little higher and closer than the last, as the temper goes.
for index, at in enumerate(plug["stamps"]):
    calm = index < 6
    effects.add(at, thud()[: int((0.4 if calm else 0.11) * RATE)], 0.6 if calm else 0.42, np.sin(index * 2.1) * 0.5)
    effects.add(at, slap(0.8 + index * 0.035), 0.4, np.sin(index * 2.1) * 0.5)
# The wheel: a click per name, until the clicks are a whir, and it stops dead.
passed, last = 0, -1.0
while True:
    at = np.log((passed + back["headStart"]) / back["gain"] + 1) / back["rate"]
    if back["start"] + at >= back["stop"]:
        break
    gap = at - last
    if gap > 0.09:
        effects.add(back["start"] + at, clack(), 0.5)
    else:
        effects.add(back["start"] + at, tick(), min(0.4, max(0.12, gap * 8)))
    passed, last = passed + 1, at
t = seconds(back["stop"] - back["start"] - 1)
rise = t / t[-1]
whir = band(noise(len(t) / RATE + 0.001)[: len(t)], 500, 5000) * rise**2.2
whir += 0.35 * np.sin(2 * np.pi * np.cumsum(90 + 520 * rise**2.4) / RATE) * rise**1.6
effects.add(back["start"] + 1, whir, 0.4)
effects.add(back["stop"], thud(), 0.9)
effects.add(back["stop"], slap(0.8), 0.5)
for step, note in enumerate((72, 76, 79, 84)):
    effects.add(back["stop"] + 0.125 * (step + 1), mallet(note, 1.2), 0.28, -0.3 + step * 0.2)
for scene in (flood, brand, *([] if SWEEP else [back]), *([PHONE] if PHONE else []), away, plug, end):
    effects.add(scene["start"] - 0.32, whoosh(0.34), 0.26)
if PHONE:
    # A card is dragged, clicks when it has gone far enough, and flies off. Each a little higher.
    for index, at in enumerate(PHONE["swipes"]):
        effects.add(at - 0.4, whoosh(0.42), 0.32, 0.1)
        effects.add(at - 0.12, tick(), 0.5, 0.1)
        effects.add(at, slap(0.9 + index * 0.12), 0.5, 0.3)
        effects.add(at + 0.1, plop(420 + index * 90, 1150 + index * 160), 0.2, 0.3)
if PHONE and "clear" in PHONE:
    # The drops of the colon let go.
    effects.add(PHONE["clear"] + 0.12, plop(900, 260), 0.45)
    for step, note in enumerate((72, 76, 79)):
        effects.add(PHONE["clear"] + 0.125 * (step + 1), mallet(note, 1.0), 0.24, -0.2 + step * 0.2)
effects.add(end["fly"], whoosh(0.65), 0.6, 0.1)
effects.add(end["card"], plop(900, 260), 0.5)
effects.add(end["word"] + 0.3, whoosh(0.4, up=False), 0.25, 0.4)
effects.add(end["word"] + 0.4, slap(0.8), 0.4)

# --- Mix ---

room_t = seconds(0.5)
ROOM = np.stack([band(noise(0.5), 400, 6000) * np.exp(-room_t * 13) for _ in range(2)], axis=1)
ROOM /= np.sqrt((ROOM**2).sum(axis=0))


def finish(sound, name):
    wet = np.stack([fftconvolve(sound[:, c], ROOM[:, c])[:LENGTH] for c in range(2)], axis=1)
    mixed = np.tanh((sound + wet * 0.1) * 0.9)
    fade = np.minimum(1, (LENGTH - np.arange(LENGTH)) / (0.35 * RATE))[:, None]
    mixed *= fade
    mixed *= 0.84 / np.abs(mixed).max()
    wavfile.write(HERE / "out" / f"{name}{SUFFIX}.wav", RATE, (mixed * 32767).astype(np.int16))


# The song steps back a little under each effect.
level = np.abs(effects.sound).max(axis=1)
follow = np.maximum.reduceat(level, np.arange(0, LENGTH, 480))
for index in range(1, len(follow)):
    follow[index] = max(follow[index], follow[index - 1] * 0.86)
duck = 1 - 0.4 * np.clip(np.interp(np.arange(LENGTH), np.arange(len(follow)) * 480, follow), 0, 1)

song_level = np.sqrt((music.sound**2).mean())
finish(music.sound * duck[:, None] * (0.2 / song_level) + effects.sound * 0.8, "soundtrack")
finish(effects.sound, "effects")
