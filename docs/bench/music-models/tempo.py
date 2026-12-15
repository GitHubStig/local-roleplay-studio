# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = ["mlx-audio[music]==0.6.11", "soundfile", "librosa"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Whether ACE Music V1 Flash's tempo can be steered, on the Mac through mlx-audio. See README.md.

    uv run tempo.py plans     # the plan alone, for each brief, way of asking and seed: to tempo-plans.jsonl
    uv run tempo.py tracks [brief…]  # 60 s of music, made as the app makes it: to out/tempo/ and tempo-tracks.jsonl

Ways: `brief` as the cue writer writes it, its speed in words; `word`, a closing sentence with the
Cue's tempo ("The tempo is slow."); `number`, one with beats a minute; `pinned`, the brief as it is,
its plan's bpm changed before the score and the music are written.
"""
import json, re, sys, time
from pathlib import Path
import numpy as np
from mlx_audio.music.models.ace_music import prompting
from mlx_audio.music.utils import load_model

HERE = Path(__file__).parent
# Two written by the app on the public tavern Scenario, one calm and one fast written for this.
BRIEFS = {
    'search': ('slow', 62, 'A maritime noir piece defined by a sense of cold, sudden exposure. A singular, low cello note provides a heavy, vibrating foundation, over which a sharp, brittle harpsichord melody strikes like ice. The texture is thin and freezing, stripping away the previous rhythmic warmth to leave only a hollow, echoing void that loops back to the initial strike.'),
    'opening': ('moderate', 90, 'A maritime folk noir piece driven by a nervous, uneven rhythm. A low, pulsing cello line provides a heavy foundation, shadowed by the uneasy, wheezing breath of a squeezebox that feels like held breath. Sparse, clicking wooden percussion mimics the frantic, silent movement of fingers on wood, creating a sense of internal agitation beneath a calm surface. The texture remains thin and tense, looping with a constant, simmering anxiety.'),
    'tavern': ('slow', 62, 'A wary, tired folk piece for a rain-soaked harbour tavern: a lone fiddle plays a slow melody, a low cello beneath it, and a soft squeezebox joins partway. Quiet, close and a little warm.'),
    'chase': ('fast', 145, 'Fear and urgency in a dark harbour alley: fast, driving low strings and hand drums, a fiddle in short, sharp phrases, the tension never letting go.'),
}


def asked(brief, way):
    word, bpm, text = BRIEFS[brief]
    return {'word': f'{text} The tempo is {word}.', 'number': f'{text} {bpm} BPM.'}.get(way, text)


pin = {}
set_duration = prompting.replace_cot_duration


def set_plan(plan, *args, **kwargs):
    plan = set_duration(plan, *args, **kwargs)
    return prompting.replace_cot_field(plan, 'bpm', str(pin['bpm'])) if pin else plan


prompting.replace_cot_duration = set_plan


def plans(model):
    for brief in BRIEFS:
        for way in ('brief', 'word', 'number'):
            got = []
            for seed in range(1, 9):
                chat = prompting.build_chat_prompt(prompting.prepare_user_prompt(asked(brief, way), '') + '\n\n# Reference\nnone\nuse_abc: true')
                ids = list(model._sample(chat, 'plan', seed=seed, limit=1024))
                text, _ = prompting.extract_cot(model.tokenizer.decode(ids, skip_special_tokens=False))
                try:
                    meta = prompting.parse_cot_metadata(text)
                except (TypeError, ValueError):
                    meta = {}
                got.append(meta.get('bpm'))
                with open(HERE / 'tempo-plans.jsonl', 'a') as f:
                    f.write(json.dumps(dict(machine='mac', brief=brief, way=way, seed=seed, asked=BRIEFS[brief][1], bpm=meta.get('bpm'), key=meta.get('keyscale'), caption=meta.get('caption'), date=time.strftime('%Y-%m-%d'))) + '\n')
            print(f'{brief:8} {way:7} asked {BRIEFS[brief][1]:3}:', got, flush=True)


def heard(audio, rate):
    """The tempo a beat tracker hears (often double or half, on sparse music), and notes a second."""
    import librosa
    mono = librosa.resample(audio.mean(axis=1), orig_sr=rate, target_sr=22050)
    tempo = float(np.atleast_1d(librosa.beat.beat_track(y=mono, sr=22050)[0])[0])
    return round(tempo), round(len(librosa.onset.onset_detect(y=mono, sr=22050)) / (len(mono) / 22050), 1)


def tracks(model):
    import soundfile
    out = HERE / 'out' / 'tempo'
    out.mkdir(parents=True, exist_ok=True)
    for brief in sys.argv[2:] or BRIEFS:
        for way in ('brief', 'number', 'pinned'):
            for seed in (1, 2):
                pin.clear()
                if way == 'pinned':
                    pin['bpm'] = BRIEFS[brief][1]
                start = time.perf_counter()
                results = list(model.generate(asked(brief, way), duration=60, seed=seed, generate_score=True))
                took = time.perf_counter() - start
                audio = np.clip(np.concatenate([np.asarray(r.audio) for r in results]), -1, 1)
                soundfile.write(out / f'{brief}-{way}-s{seed}.flac', audio, model.sample_rate)
                said = results[-1].prompt
                meta, score = prompting.parse_cot_metadata(said['plan']), said['score'] or ''
                q = re.search(r'^Q:\s*(.*)$', score, re.M)
                bpm, onsets = heard(audio, model.sample_rate)
                row = dict(machine='mac', brief=brief, way=way, seed=seed, asked=BRIEFS[brief][1], plan_bpm=meta.get('bpm'), score_q=q and q[1], heard_bpm=bpm, onsets=onsets, seconds=round(len(audio) / model.sample_rate, 1), took=round(took, 1), caption=meta.get('caption'), date=time.strftime('%Y-%m-%d'))
                print(json.dumps({k: v for k, v in row.items() if k != 'caption'}), flush=True)
                with open(HERE / 'tempo-tracks.jsonl', 'a') as f:
                    f.write(json.dumps(row) + '\n')


if __name__ == '__main__':
    {'plans': plans, 'tracks': tracks}[sys.argv[1]](load_model('ACE-Music/ACE-Music-V1-Flash'))
