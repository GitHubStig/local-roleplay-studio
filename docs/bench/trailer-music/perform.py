# /// script
# requires-python = ">=3.15,<3.16"
# dependencies = ["mlx-audio[music]==0.6.11", "soundfile"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
ACE Music V1 Flash performing a score it's given, in ABC notation, as our own words describe it. Through
python/music/make.py's own parts, on the Mac. See README.md.

    uv run perform.py <takes.json>     # every take, to out/ beside it

takes.json: [{"name", "score", "words", "seconds", "seed"}], the score's path from its folder. The words
go in twice, as the brief and as the plan's description, in place of the one Flash would write from the
brief; the plan's tempo, key and metre are the score's, as in Flash's own program, the tempo written
first so the rest follows it.
"""
import importlib.util, json, sys, time
from pathlib import Path

spec = importlib.util.spec_from_file_location('make', Path(__file__).resolve().parents[3] / 'python/music/make.py')
make = importlib.util.module_from_spec(spec)
spec.loader.exec_module(make)
write, plan = make.write, make.plan
score, words, fields = '', '', {}


def given_write(model, text, stage, *args, **options):
    """make.py's `write`, with the score given and the plan begun with its tempo."""
    encode = lambda s: model.tokenizer.encode(s, add_special_tokens=False)
    if stage == 'abc':
        return encode(score + '\n</abc>')
    if stage == 'plan' and text.endswith('assistant\n'):
        begun = f"<think>\nbpm: {fields['bpm']}\n"
        return encode(begun) + write(model, text + begun, stage, *args, **options)
    return write(model, text, stage, *args, **options)


def given_plan(model, chat, seconds, seed):
    """make.py's `plan`, with the score's fields and our words put in."""
    from mlx_audio.music.models.ace_music import prompting
    text, _ = plan(model, chat, seconds, seed)
    # The plan is YAML, where a colon and a space inside a plain value is an error: quoted, if there's one.
    for key, value in {**fields, 'caption': json.dumps(words) if ': ' in words else words}.items():
        text = prompting.replace_cot_field(text, key, value)
    return text, prompting.parse_cot_metadata(text)


make.write, make.plan = given_write, given_plan


def main(path):
    global score, words, fields
    import mlx.core as mx, numpy as np, soundfile
    from mlx_audio.music.models.ace_music import prompting
    path = Path(path).resolve()
    out = path.parent / 'out'
    out.mkdir(exist_ok=True)
    model = make.load()
    for take in json.loads(path.read_text()):
        start, words = time.perf_counter(), take['words']
        score = (path.parent / take['score']).read_text().strip()
        fields = prompting.score_fields(score)
        codes, conditions, _ = make.compose(model, words, '', take['seconds'], take['seed'])
        latent, _ = model.dit.generate(codes, conditions, mx.zeros((0, 128)), seed=take['seed'], redo=0, steps=make.STEPS, scale=1.0, full_context=True)
        audio = make.level(np.asarray(model.decoder.decode(latent)))
        soundfile.write(out / f"{take['name']}.flac", audio, model.sample_rate)
        print(f"{take['name']}: {len(audio) / model.sample_rate:.1f} s of music in {time.perf_counter() - start:.0f} s, {mx.get_peak_memory() / 1e9:.1f} GB at the most", flush=True)


if __name__ == '__main__':
    main(sys.argv[1])
