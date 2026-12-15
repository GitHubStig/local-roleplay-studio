# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = ["mlx-audio[music]==0.6.11", "soundfile"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Renders the music bench's cases with ACE Music V1 Flash through mlx-audio (the Mac), with the
captions, lyrics, lengths, tempos and keys `ace.py` gives ACE-Step, timing each and noting MLX's
peak memory. See README.md.

    uv run flash.py                          # the cases the owner liked from ACE-Step, seed 1
    SEED=2 uv run flash.py tavern-d-60       # only this
    CAPTION=ours uv run flash.py             # with our caption kept in the plan, not the model's own rewrite
    BITS=16 uv run flash.py tavern-d-60      # the language model and text encoders whole (8-bit is the default)

The tempo and key go into the model's plan, as its own program's `bpm` and `keyscale` settings put
them; mlx-audio 0.6.11 has no option for either, so `set_plan` adds them where it sets the length.
mlx-audio turns lyrics that are only section tags into "[Instrumental]", so an instrumental's course
comes from its caption alone. Output goes to out/ace-music-v1-flash/ (-our-caption), each clip's plan beside it
(.json), results to results.jsonl.
"""
import json, os, sys, time
from pathlib import Path
import mlx.core as mx
import soundfile
import yaml
from mlx_audio.music.generate import generate_music
from mlx_audio.music.models.ace_music import prompting
from mlx_audio.music.utils import load_model
from ace import CASES

HERE = Path(__file__).parent
REPO = 'ACE-Music/ACE-Music-V1-Flash'
SEED = int(os.environ.get('SEED', '1'))
BITS = int(os.environ.get('BITS', '8'))
# The model restates the caption in its plan, and the music follows the plan: `ours` puts ours back.
OURS = os.environ.get('CAPTION') == 'ours'
LIKED = ['tavern-d-60', 'tense-d-60', 'buffet-d-60', 'heaven-e-60', 'song-150']

plan_settings = {}
set_duration = prompting.replace_cot_duration


def set_plan(plan, *args, **kwargs):
    plan = set_duration(plan, *args, **kwargs)
    for key, value in plan_settings.items():
        plan = prompting.replace_cot_field(plan, key, value)
    return plan


prompting.replace_cot_duration = set_plan


def main():
    name = 'ace-music-v1-flash' + ('' if BITS == 8 else f'-{BITS}bit') + ('-our-caption' if OURS else '')
    out = HERE / 'out' / name
    out.mkdir(parents=True, exist_ok=True)
    start = time.perf_counter()
    model = load_model(REPO, weight_bits=BITS)
    loaded = time.perf_counter() - start
    print(f'loaded in {loaded:.1f} s, {mx.get_active_memory() / 1e9:.1f} GB', flush=True)
    for case in sys.argv[1:] or LIKED:
        caption, lyrics, seconds, bpm, key = CASES[case]
        plan_settings.update(bpm=str(bpm), keyscale=key)
        if OURS:  # as YAML, wrapped as the model writes its own
            plan_settings['caption'] = yaml.safe_dump({'caption': caption}, width=90).removeprefix('caption: ').strip()
        mx.reset_peak_memory()
        start = time.perf_counter()
        path = generate_music(caption, lyrics, model, duration=seconds, seed=SEED, verbose=False,
                              output_path=out / f'{case}-s{SEED}.wav',
                              metadata_output=out / f'{case}-s{SEED}.json')
        took = time.perf_counter() - start
        row = dict(machine='mac', model=name, case=case, seed=SEED, steps=15, asked=seconds, bpm=bpm, key=key,
                   length=round(soundfile.info(path).duration, 1), took=round(took, 1), load=round(loaded, 1),
                   peak_gb=round(mx.get_peak_memory() / 1e9, 1), file=path.name, date=time.strftime('%Y-%m-%d'))
        print(json.dumps(row), flush=True)
        with open(HERE / 'results.jsonl', 'a') as f:
            f.write(json.dumps(row) + '\n')
        mx.clear_cache()


main()
