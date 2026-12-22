#!/usr/bin/env python3
"""Generate one Re:bots riso illustration, a transparent cutout or a full-bleed picture.

usage: generate.py <slug> "<subject>" [--icon | --full-bleed] [--edit SLUG] [--master-only] [--size 1536x1024] [--quality high] [--webp-width 1200]

Writes the master PNG to apps/web/illustrations/<slug>.png, the served WebP to
apps/web/public/illustrations/<slug>.webp, and a review sheet (paper + yellow) to the
system temp directory. With --edit, the subject is one change to an existing master, which
is sent along so the rest stays as drawn. Needs OPENAI_API_KEY in the environment and
ImageMagick (`magick`).
"""
import argparse
import base64
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import uuid

MODEL = "gpt-image-2.6-sunburst"
REPO = pathlib.Path(__file__).resolve().parents[4]
MASTERS = REPO / "apps/web/illustrations"
SERVED = REPO / "apps/web/public/illustrations"

# Only the members a subject names are described to the model. Sending the whole cast every
# time brought the same robots, mailbox, tickets and keycap into every scene. The prompts say
# what to draw: the model treats a named thing as a request, even inside "no ...".
CAST = {
    "robot": "small friendly white robots with rounded-square heads, two dark oval eyes, a short antenna tipped with an orange ball and a yellow chest panel",
    "mailbox": "a chunky cobalt-blue retro desk mailbox with a slot on top and a yellow front plate whose keyhole is two round drops joined by a thin waist",
    "ticket": "white paper tickets with dotted grey lines and one small orange dot in a corner",
    "keycap": "a giant chunky yellow keyboard keycap with a black digit 1",
}


def cast_for(subject: str) -> str:
    named = [look for word, look in CAST.items() if word in subject.lower()]
    on_model = f"Draw them on-model: {'; '.join(named)}. " if named else ""
    return f"{on_model}The scene holds exactly what the description lists, and any character in it is a robot."


ICON = (
    "Spot icon: draw exactly that one object, alone, centred with generous padding. "
    "Chunky simple shapes, a thick black outline and very coarse halftone dots, readable at 80 pixels wide."
)
STYLE = (
    "Style: risograph print in three spot inks, sunflower yellow #ffde09, orange #fe7802 and black, plus a cobalt "
    "blue made from overprinted ink. Every tone is built from 1-bit ordered dither and coarse halftone dots, with "
    "slight ink misregistration between colours and a flat printed finish."
)
CUTOUT = (
    "Isolated cutout: the objects float on a fully transparent background with clean alpha edges, and the only "
    "thing under them is a small dithered contact shadow. Lettering appears only where the description asks for it."
)
FULL_BLEED = (
    "Full-bleed poster: the printed scene fills the whole canvas to all four edges, sky, ground and background "
    "included, every part of it inked. The characters and the main object sit in the middle of the frame, and the outer "
    "fifth on each side holds only scenery, so the picture can be cropped. Lettering appears only where the "
    "description asks for it."
)


EDIT = (
    "Redraw the attached illustration with one change: {change} Every other character and object keeps its "
    "design, size, place, colours, outlines and halftone dots, and the framing stays the same."
)


def multipart(fields: dict, files: dict) -> tuple[bytes, str]:
    boundary = uuid.uuid4().hex
    parts = []
    for name, value in fields.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
    for name, path in files.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"; filename="{path.name}"\r\n'
            f"Content-Type: image/png\r\n\r\n".encode() + path.read_bytes() + b"\r\n"
        )
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def ink_box(image: pathlib.Path) -> str:
    """The geometry of what is drawn: pixels at least a quarter opaque, the faint halo left out."""
    return subprocess.run(
        ["magick", str(image), "-alpha", "extract", "-threshold", "25%", "-format", "%@", "info:"],
        check=True, capture_output=True, text=True,
    ).stdout.strip()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("slug")
    parser.add_argument("subject")
    shape = parser.add_mutually_exclusive_group()
    shape.add_argument("--full-bleed", action="store_true", help="a picture with its own background that fills a panel; the subject describes the background too")
    shape.add_argument("--icon", action="store_true", help="one object alone, sized for a list item; the subject describes it in full")
    parser.add_argument("--edit", metavar="SLUG", help="redraw the master of SLUG with the one change the subject describes")
    parser.add_argument("--master-only", action="store_true", help="write the master and the review sheet, no served WebP")
    parser.add_argument("--size", default=None, help="WIDTHxHEIGHT; default 1536x1024 for a scene, 1024x1024 for an icon, the reference's size with --edit")
    parser.add_argument("--quality", default="high")
    parser.add_argument("--webp-width", type=int, default=None, help="served width; default 1200 for a scene, 320 for an icon")
    args = parser.parse_args()
    reference = MASTERS / f"{args.edit}.png" if args.edit else None
    if reference and not reference.is_file():
        print(f"No master to edit at {reference}.", file=sys.stderr)
        return 2

    key = os.environ.get("OPENAI_API_KEY")
    if not key:
        print("OPENAI_API_KEY is not set. See the skill for where the owner keeps it.", file=sys.stderr)
        return 2
    if not shutil.which("magick"):
        print("ImageMagick (`magick`) is required: brew install imagemagick", file=sys.stderr)
        return 2

    if reference:
        size = args.size or subprocess.run(
            ["magick", "identify", "-format", "%wx%h", str(reference)], check=True, capture_output=True, text=True,
        ).stdout.strip()
    else:
        size = args.size or ("1024x1024" if args.icon else "1536x1024")
    webp_width = args.webp_width or (320 if args.icon else 1200)

    framing = FULL_BLEED if args.full_bleed else CUTOUT
    options = {
        "model": MODEL,
        "size": size,
        "quality": args.quality,
        "background": "opaque" if args.full_bleed else "transparent",
        "output_format": "png",
        "n": 1,
    }
    headers = {"Authorization": f"Bearer {key}"}
    if reference:
        prompt = f"{EDIT.format(change=args.subject.strip())} {STYLE} {framing}"
        data, content_type = multipart({**options, "prompt": prompt}, {"image": reference})
        endpoint = "edits"
    else:
        prompt = f"{args.subject.strip()} {ICON if args.icon else cast_for(args.subject)} {STYLE} {framing}"
        data, content_type = json.dumps({**options, "prompt": prompt}).encode(), "application/json"
        endpoint = "generations"
    request = urllib.request.Request(
        f"https://api.openai.com/v1/images/{endpoint}",
        data=data,
        headers={**headers, "Content-Type": content_type},
    )
    try:
        with urllib.request.urlopen(request, timeout=600) as response:
            image = base64.b64decode(json.loads(response.read())["data"][0]["b64_json"])
    except urllib.error.HTTPError as error:
        print(f"OpenAI returned {error.code}: {error.read()[:400].decode(errors='replace')}", file=sys.stderr)
        return 1

    master = MASTERS / f"{args.slug}.png"
    served = SERVED / f"{args.slug}.webp"
    master.parent.mkdir(parents=True, exist_ok=True)
    master.write_bytes(image)

    if not args.master_only:
        served.parent.mkdir(parents=True, exist_ok=True)
        # An icon is served cropped to its ink, so a row of icons lines up on what is drawn.
        crop = ["-crop", ink_box(master), "+repage"] if args.icon else []
        fit = f"{webp_width}x{webp_width}>" if args.icon else f"{webp_width}x>"
        subprocess.run(
            ["magick", str(master), *crop, "-resize", fit, "-quality", "80",
             "-define", "webp:alpha-quality=90", str(served)],
            check=True,
        )
    sheet = pathlib.Path(tempfile.gettempdir()) / f"rebots-{args.slug.replace('/', '-')}-review.png"
    subprocess.run(
        ["magick", "(", str(master), "-background", "#f9f7ee", "-flatten", ")",
         "(", str(master), "-background", "#ffde09", "-flatten", ")",
         "+append", "-resize", "1600x", str(sheet)],
        check=True,
    )
    corner = subprocess.run(
        ["magick", str(master), "-format", "%[fx:p{2,2}.a]", "info:"],
        check=True, capture_output=True, text=True,
    ).stdout.strip()

    print(f"master  {master.relative_to(REPO)}")
    if not args.master_only:
        print(f"served  {served.relative_to(REPO)} ({served.stat().st_size // 1024} KB)")
    print(f"review  {sheet}")
    if not args.full_bleed and float(corner) > 0.02:
        print("WARNING: the corner is not transparent; the model painted a background. Regenerate.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
