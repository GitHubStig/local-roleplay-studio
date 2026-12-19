"""One row per edit: the original, the PC's, the Mac's. uv run --no-project --with pillow --with numpy python sheet-edits.py"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out/edits")
R = {}
for line in open(f"{D}/results.jsonl"):
    r = json.loads(line)
    R[r["name"]] = r
F = "/System/Library/Fonts/Helvetica.ttc"
font = lambda n, b=0: ImageFont.truetype(F, n, index=b)
ROWS = [
    ("words", "sign", None, 'Whole picture: the sign\'s words to "THE SILVER STAG"'),
    ("coat", "kael", None, "Whole picture: his coat dark green"),
    ("coat-painted", "kael", "coat-mask", "Painted: his coat dark green (the area outlined on the original)"),
    ("face", "kael", "face-mask", "Painted, with a sheet's view: his face (the area outlined on the original)"),
]
w, h, g = 832, 1216, 14
im = Image.new("RGB", (3 * (w + g) + g, len(ROWS) * (h + 138) + g), "#f4f4f2")
d = ImageDraw.Draw(im)
load = lambda n: Image.open(f"{D}/{n}.png").convert("RGB")
for n, (key, src, mask, title) in enumerate(ROWS):
    y = n * (h + 138)
    d.text((g, y + 10), title, font=font(34, 1), fill="#111")
    o = load(src)
    a = np.asarray(o, int)
    shown = o.copy()
    if mask:
        m = np.asarray(load(mask).convert("L")) > 127
        edge = m & ~(np.roll(m, 3, 0) & np.roll(m, -3, 0) & np.roll(m, 3, 1) & np.roll(m, -3, 1))
        s = np.asarray(shown).copy()
        s[edge] = (255, 255, 0)
        shown = Image.fromarray(s)
    cells = [("Original", "", shown)]
    if key == "face":
        v = load("view").resize((256, 320))
        shown.paste(v, (w - 256, h - 320))
        cells = [("Original, with the sheet's view", "", shown)]
    for name, col in (("PC RTX 4070 · ComfyUI · Ideogram 4.6 Edit (int8)", "pc"), ("Mac M5 Pro · mflux 0.25.0 · Ideogram 4.6 Edit (8-bit)", "mac")):
        e = load(f"{key}-{col}")
        kept = 100 * (np.asarray(e, int) == a).all(axis=2).mean()
        r = R[f"{key}-{col}"]
        print(key, col, e.size, f"{r['seconds']} s, {r.get('footprintGB')} GB, {kept:.1f}% of pixels left exactly", "" if not mask else f"outside the area: {100 * (np.asarray(e, int) == a).all(axis=2)[~m].mean():.1f}%")
        cells.append((name, f"12 steps, {r['seconds']:.0f} s, seed {r['seed']}, {kept:.0f}% left exactly", e))
    for c, (a1, b1, p) in enumerate(cells):
        x = g + c * (w + g)
        d.text((x, y + 56), a1, font=font(28, 1), fill="#111")
        d.text((x, y + 92), b1, font=font(24), fill="#444")
        im.paste(p, (x, y + 128))
im.save(f"{D}/ideogram-4.6-4-edits.png")
print(f"{D}/ideogram-4.6-4-edits.png", im.size)
