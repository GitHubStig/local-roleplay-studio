# /// script
# requires-python = ">=3.15,<3.16"
# dependencies = ["mlx-audio[music]", "soundfile"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Makes one track with ACE Music V1 Flash through mlx-audio, on the Mac (MLX, Apple silicon only). The
Deno server runs it once per track (`uv run python/music/make.py --brief=… --seconds … --seed …
--out ….flac`), so its memory (about 9 GB) is freed when it's done, and a cancelled one is stopped
by ending it; loading takes under 2 s. Measured 2026-12-15 (docs/bench/music-models/README.md).

The model writes its own plan from the brief (a caption, tempo, key and metre), then a score, then
the music, as ComfyUI's template has it do (server/music/comfyui/). Without lyrics it's an
instrumental. The seconds are the longest it may be.

Prints one line of JSON: the plan, as the model wrote it, the track's real length, and how long it
took. While it works, stderr has its progress ("Progress 250/1500."), by the music written so far.

The weights (10.5 GB) come from Hugging Face the first time they're needed: it says "Downloading
ACE Music V1 Flash" on stderr, then "Downloaded". `--download` fetches them ahead of time and exits.
"""
import argparse
import json
import sys
import time

from huggingface_hub import try_to_load_from_cache
from mlx_audio.music.utils import load_model

REPO = 'ACE-Music/ACE-Music-V1-Flash'


def say(line):
    print(line, file=sys.stderr, flush=True)


def load():
    """The model, downloading it on first use."""
    cached = isinstance(try_to_load_from_cache(REPO, 'config.json'), str)
    if not cached:
        say('Downloading ACE Music V1 Flash')
    model = load_model(REPO)
    if not cached:
        say('Downloaded')
    return model


def progress(stage, done, total):
    # The plan and the score are short next to the music; each stretch is rendered as it's written.
    if stage == 'music':
        say(f'Progress {done}/{total}.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--brief', help='what the music should be, in plain words')
    parser.add_argument('--lyrics', default='', help='none for an instrumental')
    parser.add_argument('--seconds', type=float, help='the longest it may be')
    parser.add_argument('--seed', type=int, default=0)
    parser.add_argument('--out', help='where to write the FLAC')
    parser.add_argument('--download', action='store_true', help='fetch the weights and exit')
    args = parser.parse_args()
    if args.download:
        load()
        return print(json.dumps({'downloaded': REPO}))
    if not (args.brief and args.seconds and args.out):
        parser.error('--brief, --seconds and --out are required')

    import numpy as np
    import soundfile

    start = time.perf_counter()
    model = load()
    loaded = time.perf_counter()
    results = list(model.generate(args.brief, lyrics=args.lyrics, duration=args.seconds,
                                  seed=args.seed, generate_score=True, progress_callback=progress))
    audio = np.concatenate([np.asarray(r.audio) for r in results])
    soundfile.write(args.out, np.clip(audio, -1, 1), model.sample_rate, format='FLAC')
    print(json.dumps({
        'plan': results[-1].prompt['plan'],
        'seconds': round(len(audio) / model.sample_rate, 2),
        'loaded': round(loaded - start, 1),
        'took': round(time.perf_counter() - loaded, 1),
        'peakGb': round(max(r.peak_memory_usage for r in results), 1),
    }))


main()
