"""One row per scene, one column per setting: uv run --no-project --with pillow python sheet.py"""
import json, os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
rows = {}
for line in open(f"{OUT}/results.jsonl"):
    r = json.loads(line)
    rows[r["name"]] = r
F = "/System/Library/Fonts/Helvetica.ttc"
font = lambda n, b=0: ImageFont.truetype(F, n, index=b)
COLS = [
    ("PC RTX 4070 · ComfyUI · Ideogram 4.6 (int8)", "pc"),
    ("Mac M5 Pro · mflux 0.25.0 · Ideogram 4.6 (bf16)", "mac-bf16"),
    ("Mac M5 Pro · mflux 0.25.0 · Ideogram 4.6 (8-bit)", "mac-q8"),
]
SCENES = [("sign", "The sign"), ("window", "Kael at the window"), ("two", "Kael and Elara")]
w, g = 832, 14
sizes = {k: Image.open(f"{OUT}/{k}-pc.png").size for k, _ in SCENES}
heights = {k: round(w * s[1] / s[0]) for k, s in sizes.items()}
im = Image.new("RGB", (len(COLS) * (w + g) + g, sum(h + 138 for h in heights.values()) + g), "#f4f4f2")
d = ImageDraw.Draw(im)
y = 0
for key, title in SCENES:
    d.text((g, y + 10), title, font=font(34, 1), fill="#111")
    for c, (name, col) in enumerate(COLS):
        x = g + c * (w + g)
        r = rows[f"{key}-{col}"]
        peak = f", peak {r['footprintGB']:.1f} GB" if r.get("footprintGB") else ""
        d.text((x, y + 56), name, font=font(28, 1), fill="#111")
        d.text((x, y + 92), f"12 steps, no guidance, {r['seconds']:.0f} s{peak}, seed {r['seed']}", font=font(24), fill="#444")
        p = Image.open(f"{OUT}/{key}-{col}.png").convert("RGB")
        im.paste(p.resize((w, heights[key]), Image.LANCZOS), (x, y + 128))
    y += heights[key] + 138
im.save(f"{OUT}/ideogram-4.6-1-renders.png")
print(f"{OUT}/ideogram-4.6-1-renders.png", im.size)
