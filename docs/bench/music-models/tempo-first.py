# /// script
# requires-python = ">=3.15,<3.16"
# dependencies = ["mlx-audio[music]==0.6.11", "soundfile", "librosa"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Flash's tempo set as its own program sets it: `bpm` is written first in the plan, and the model writes
the rest, its caption among it, knowing the tempo. tempo.py changed it after the caption was
written, and some of those tracks looped. Through python/music/make.py's own parts. See README.md.

    uv run tempo-first.py plans    # the plan alone, for each calm or restrained, slow brief of
                                   # ../music-cues/out/plain.jsonl (briefs.ts), against its plan there
    uv run tempo-first.py tracks   # 60 s of music for tempo.py's quiet briefs, as they are and at a
                                   # tempo, four seeds each: to out/tempo-first/
"""
import importlib.util, json, re, sys, time
from pathlib import Path
import numpy as np
from tempo import BRIEFS, heard

HERE = Path(__file__).parent
SLOW = 62
FORCE = re.compile(r"\b(intens\w+|virtuos\w+|aggress\w+|frantic\w*|furious\w*|epic|powerful\w*|driving|relentless\w*|climax\w*|erupt\w*|rapid\w*|fast-paced|explosive\w*)\b", re.I)

spec = importlib.util.spec_from_file_location('make', HERE.parents[2] / 'python/music/make.py')
make = importlib.util.module_from_spec(spec)
spec.loader.exec_module(make)
write, tempo = make.write, {}


def with_tempo(model, text, stage, *args, **options):
    """make.py's `write`, with the plan begun for the model when there's a tempo."""
    if stage != 'plan' or not tempo or not text.endswith('assistant\n'):
        return write(model, text, stage, *args, **options)
    begun = f"<think>\nbpm: {tempo['bpm']}\n"
    return model.tokenizer.encode(begun, add_special_tokens=False) + write(model, text + begun, stage, *args, **options)


make.write = with_tempo


def plans(model):
    from mlx_audio.music.models.ace_music import prompting
    rows = [json.loads(line) for line in open(HERE.parent / 'music-cues/out/plain.jsonl')]
    rows = [r for r in rows if r['energy'] in ('calm', 'restrained') and r['tempo'] == 'slow']
    tempo['bpm'] = SLOW
    got = []
    for r in rows:
        chat = prompting.build_chat_prompt(prompting.prepare_user_prompt(r['brief'], '' if r['vocals'] == 'none' else '[Choir - soft, wordless]\nOoh... aah...\nOoh... aah...') + '\n\n# Reference\nnone\nuse_abc: true')
        _, meta = make.plan(model, chat, 60, r['seed'] * 100 + r['frame'])
        got.append((r['planned'], meta.get('caption') or '', r['plan_bpm'], meta.get('bpm')))
    for name, i, b in (('as it is', 0, 2), (f'{SLOW} BPM first', 1, 3)):
        counts = [len(FORCE.findall(g[i])) for g in got]
        print(f'{name}: {len(got)} plans, {np.mean(counts):.2f} forceful words each, {sum(c > 1 for c in counts)} with two or more, {sum((g[b] or 0) > 100 for g in got)} over 100 BPM', flush=True)
    for g in got[::40]:
        print(' as it is:', g[2], g[0][:260], '\n first:   ', g[3], g[1][:260], '\n')


def tracks(model):
    import mlx.core as mx, soundfile
    out = HERE / 'out' / 'tempo-first'
    out.mkdir(parents=True, exist_ok=True)
    for brief in ('tavern', 'search', 'opening'):
        for seed in (1, 2, 3, 4):
            for way in ('brief', 'first'):
                tempo.clear()
                if way == 'first':
                    tempo['bpm'] = BRIEFS[brief][1]
                codes, conditions, plan = make.compose(model, BRIEFS[brief][2], '', 60, seed)
                latent, _ = model.dit.generate(codes, conditions, mx.zeros((0, 128)), seed=seed, redo=0, steps=make.STEPS, scale=1.0, full_context=True)
                audio = make.level(np.asarray(model.decoder.decode(latent)))
                soundfile.write(out / f'{brief}-{way}-s{seed}.flac', audio, model.sample_rate)
                bpm, onsets = heard(audio, model.sample_rate)
                row = dict(machine='mac', brief=brief, way=way, seed=seed, asked=BRIEFS[brief][1], plan_bpm=conditions['bpm'], heard_bpm=bpm, onsets=onsets, forceful=len(FORCE.findall(conditions['caption'])), seconds=round(len(audio) / model.sample_rate, 1), caption=conditions['caption'], date=time.strftime('%Y-%m-%d'))
                print({k: v for k, v in row.items() if k not in ('caption', 'machine', 'date')}, flush=True)
                with open(HERE / 'tempo-first.jsonl', 'a') as f:
                    f.write(json.dumps(row) + '\n')


if __name__ == '__main__':
    {'plans': plans, 'tracks': tracks}[sys.argv[1]](make.load())
