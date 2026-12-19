# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow", "numpy"]
# ///
"""Pixel differences (mean and maximum, of 255) between two runs' pictures.

    uv run compare.py out/0.24.0 out/0.24.0    each case's run 1 against its run 2
    uv run compare.py out/0.24.0 out/0.25.0    run 1 against run 1
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

a, b = map(Path, sys.argv[1:3])
other = 2 if a == b else 1
for one in sorted(a.glob("*-1.png")):
    two = b / one.name.replace("-1.png", f"-{other}.png")
    if not two.exists():
        print(f"{one.stem[:-2]}: missing")
        continue
    x, y = (np.asarray(Image.open(p).convert("RGB")).astype(int) for p in (one, two))
    if x.shape != y.shape:
        print(f"{one.stem[:-2]}: sizes differ, {x.shape} and {y.shape}")
        continue
    d = np.abs(x - y)
    print(f"{one.stem[:-2]}: mean {d.mean():.3f}, max {d.max()}")
