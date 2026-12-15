# /// script
# requires-python = ">=3.15,<3.16"
# dependencies = ["mlx-audio[music]==0.6.11", "soundfile"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Makes 60 s of music from the same moments' briefs in two or more runs of briefs.ts, as the app does on
a Mac (python/music/make.py's own parts), to screen with ../music-models/loops.py. See README.md.

    uv run render.py <how many moments> <label>...

The moments are picked at random, the same ones each time, from those every run has; each track's seed is
its moment's. Output: out/render/<label>/<n>-<story>-f<frame>.flac
"""
import importlib.util, json, random, sys
from pathlib import Path
import numpy as np
import mlx.core as mx
import soundfile

HERE = Path(__file__).parent
CHOIR = '[Choir - soft, wordless]\nOoh... aah...\nOoh... aah...'  # server/music/aceMusicFlash.ts
spec = importlib.util.spec_from_file_location('make', HERE.parents[2] / 'python/music/make.py')
make = importlib.util.module_from_spec(spec)
spec.loader.exec_module(make)

count, labels = int(sys.argv[1]), sys.argv[2:]
runs = {label: {(r['story'], r['run'], r['seed'], r['frame']): r for r in map(json.loads, open(HERE / 'out' / f'{label}.jsonl'))} for label in labels}
moments = sorted(set.intersection(*(set(r) for r in runs.values())))
picked = random.Random(15).sample(moments, count)
model = make.load()
for n, moment in enumerate(picked):
    for label in labels:
        out = HERE / 'out' / 'render' / label
        out.mkdir(parents=True, exist_ok=True)
        path = out / f"{n:02}-{moment[0].removeprefix('music-')}-f{moment[3] + 1}.flac"
        if path.exists():
            continue
        row = runs[label][moment]
        codes, conditions, _ = make.compose(model, row['brief'], '' if row['vocals'] == 'none' else CHOIR, 60, n + 1)
        latent, _ = model.dit.generate(codes, conditions, mx.zeros((0, 128)), seed=n + 1, redo=0, steps=make.STEPS, scale=1.0, full_context=True)
        soundfile.write(path, make.level(np.asarray(model.decoder.decode(latent))), model.sample_rate)
        print(label, path.name, conditions['bpm'], flush=True)
