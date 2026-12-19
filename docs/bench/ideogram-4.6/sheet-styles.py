"""The nine scenes, three to a sheet: one row per scene, one column per setting.
uv run --no-project --with pillow python sheet-styles.py <prompts.json>"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
rows = {}
for line in open(f"{OUT}/styles/results.jsonl"):
    r = json.loads(line)
    rows[r["name"]] = r
scenes = json.load(open(sys.argv[1]))
F = "/System/Library/Fonts/Helvetica.ttc"
font = lambda n, b=0: ImageFont.truetype(F, n, index=b)
COLS = [
    ("PC RTX 4070 · ComfyUI · Ideogram 4.6 (int8)", "pc"),
    ("Mac M5 Pro · mflux 0.25.0 · Ideogram 4.6 (bf16)", "mac-bf16"),
    ("Mac M5 Pro · mflux 0.25.0 · Ideogram 4.6 (8-bit)", "mac-q8"),
]
w, h, g = 1216, 832, 14
for i in range(0, len(scenes), 3):
    part = scenes[i : i + 3]
    im = Image.new("RGB", (len(COLS) * (w + g) + g, len(part) * (h + 138) + g), "#f4f4f2")
    d = ImageDraw.Draw(im)
    for n, s in enumerate(part):
        y = n * (h + 138)
        d.text((g, y + 10), f"{s['title']}  ·  {s['style']}", font=font(34, 1), fill="#111")
        for c, (name, col) in enumerate(COLS):
            x = g + c * (w + g)
            r = rows[f"{s['key']}-{col}"]
            peak = f", peak {r['footprintGB']:.1f} GB" if r.get("footprintGB") else ""
            d.text((x, y + 56), name, font=font(28, 1), fill="#111")
            d.text((x, y + 92), f"12 steps, no guidance, {r['seconds']:.0f} s{peak}, seed {r['seed']}", font=font(24), fill="#444")
            im.paste(Image.open(f"{OUT}/styles/{s['key']}-{col}.png").convert("RGB"), (x, y + 128))
    o = f"{OUT}/styles/ideogram-4.6-2-styles-{i // 3 + 1}.png"
    im.save(o)
    print(o, im.size)
