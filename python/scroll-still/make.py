# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = [
#   "numpy",
#   "pillow",
# ]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Makes one tall still of a page scrolled down in a trailer capture, for the edit to scroll smoothly
over (docs/showcase-plans.md, act 3's Compare, 2026-12-09): a take 5120 across gets only ~6
screenshots a second from Chromium, so its scroll jumps 48–96 px a frame, which sped up read as
janky. Its distinct frames are matched to find how far each scrolled, and the part below the page's
sticky header pasted at that depth:

    uv run python/scroll-still/make.py <capture.mp4> <out-prefix> --header <px> --left <px>

writes `<out-prefix>-tall.png` (the scrolled part, the header's band left in the page's colour) and
`<out-prefix>-first.png` (the take's first frame: its header and what's left of `--left`, the rail,
which stay still), and prints the total scroll in pixels.
"""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

args = argparse.ArgumentParser()
args.add_argument("capture")
args.add_argument("out")
args.add_argument("--header", type=int, required=True, help="the sticky header's foot, in pixels")
args.add_argument("--left", type=int, default=0, help="the rail's right edge, which doesn't scroll")
a = args.parse_args()

with tempfile.TemporaryDirectory() as tmp:
    # Only the frames that differ: the take holds each screenshot until the next.
    subprocess.run(
        ["ffmpeg", "-v", "error", "-i", a.capture, "-vf", "mpdecimate", "-fps_mode", "vfr", f"{tmp}/f%05d.png"],
        check=True,
    )
    files = sorted(Path(tmp).glob("f*.png"))
    frames = [Image.open(f).convert("RGB") for f in files]

gray = lambda im: np.asarray(im.convert("L")).astype(np.float32)
width, height = frames[0].size
# A band of rows below the header, matched in the next frame up to 500 px higher.
band = (a.header + (height - a.header) // 3, a.header + 2 * (height - a.header) // 3)
cols = slice(a.left + 400, width - 300)
offsets, total, prev = [0], 0, gray(frames[0])
for im in frames[1:]:
    cur = gray(im)
    want = prev[band[0]:band[1], cols]
    errs = [np.mean(np.abs(want - cur[band[0] - d:band[1] - d, cols])) for d in range(0, 500)]
    total += int(np.argmin(errs))
    offsets.append(total)
    prev = cur

tall = Image.new("RGB", (width, height + total), frames[0].getpixel((width - 2, height - 2)))
for im, o in zip(frames, offsets):
    tall.paste(im.crop((a.left, a.header, width, height)), (a.left, a.header + o))
tall.save(f"{a.out}-tall.png")
frames[0].save(f"{a.out}-first.png")
print(total)
sys.exit(0)
