# /// script
# requires-python = ">=3.15,<3.16"
# dependencies = ["mlx-audio[music]==0.6.11", "soundfile"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Whether the Mac (python/music/make.py) asks ACE Music V1 Flash for music as ComfyUI does. make.py is
run with a stand-in model, and the text, seed and limit of each stage, and the DiT's two texts, are
compared with what ComfyUI 0.49.1 sends, written out here by hand from reading its source
(comfy/text_encoders/ace_music_flash.py, comfy_extras/nodes_ace.py). ComfyUI's code isn't run, so a
mistake in the reading would pass. No model is loaded. See README.md.

    uv run parity.py

After upgrading mlx-audio, run it again; after upgrading ComfyUI, read those two files for changes first.
"""
import importlib.util, sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np

BRIEF, SECONDS, SEED = 'A slow, quiet piece for a cello.', 60, 7
HEAD = '<think>\nbpm: 73\ncaption: Slow and quiet.\n'
REST = 'keyscale: {key}\nlanguage: {language}\ntimesignature: 4\n</think>'
SCORE = 'X:1\nM:4/4\nQ:1/4=73\nK:Am\nA2 B2 c2 d2|e4 A4|\n'
CHOIR = '[Choir - soft, wordless]\nOoh... aah...'
TASK = 'Generate audio semantic tokens based on the given conditions:'


def chat(lyrics, abc='true'):
    return (f'<|im_start|>system\n# Instruction\n{TASK}<|im_end|>\n<|im_start|>user\n# Caption\n{BRIEF}\n\n# Lyric\n{lyrics or "[Instrumental]"}\n'
            f'\n\n# Reference\nnone\nuse_abc: {abc}<|im_end|>\n<|im_start|>assistant\n')


def case(lyrics='', said='duration: 60\n', key='A minor', rewritten='', language='unknown', score=SCORE + '</abc>', spoken='zxx', abc=True):
    """What the model writes, and what ComfyUI would have asked of it for that."""
    first = HEAD + said + REST.format(key='A minor', language=language)
    rest = REST.format(key=rewritten, language=language) if rewritten else ''
    plan = HEAD + 'duration: 60\n' + REST.format(key=rewritten or key, language=language)
    asked = [('plan', chat(lyrics), SEED, 1024)]
    if rewritten:
        asked.append(('plan', chat(lyrics) + HEAD + 'duration: 60\n', SEED, 1024))
    asked.append(('abc', chat(lyrics) + plan + '\n<abc>\n', SEED, 8192))
    asked.append(('music', (chat(lyrics) + plan + '\n<abc>\n' + SCORE + '</abc>' if abc else chat(lyrics, 'false') + plan) + '\n\n', SEED + 1, 1500))
    dit = (f'# Instruction\n{TASK}\n\n# Caption\nSlow and quiet.\n\n# Metas\n- bpm: 73\n- timesignature: 4\n- keyscale: {rewritten or key}\n- duration: 60 seconds\n<|endoftext|>\n',
           f'# Languages\n{spoken}\n\n# Lyric\n{lyrics}<|endoftext|>\n')
    return lyrics, (first, rest, score), asked, dit


CASES = {
    'the length as asked': case(),
    'another length': case(said='duration: 187\n', rewritten='D major'),
    'no length': case(said='', rewritten='D major'),
    'a choir': case(CHOIR, said='duration: 187\n', rewritten='D major', language='en', spoken='en'),
    'a choir, its language unknown': case(CHOIR, spoken='en'),
    'a score cut off mid-bar': case(score=SCORE + 'A2 B2'),
    'a score with no bar': case(score='X:1\nK:', abc=False),
}


class Model:
    first = 100

    def __init__(self, answers):
        self.plans, self.score, self.asked = list(answers[:2]), answers[2], []
        self.tokenizer = SimpleNamespace(decode=lambda ids, **_: ''.join(ids))

    def _sample(self, text, stage, *, seed, limit, progress=None):
        self.asked.append((stage, text, seed, limit))
        return [105, 106, 107] if stage == 'music' else [self.score if stage == 'abc' else self.plans.pop(0)]


def main():
    from mlx_audio.music.models.ace_music.conditions import Condition, format_condition
    spec = importlib.util.spec_from_file_location('make', Path(__file__).parents[3] / 'python/music/make.py')
    make = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(make)
    bad = 0
    for name, (lyrics, answers, asked, dit) in CASES.items():
        model = Model(answers)
        codes, conditions, _ = make.compose(model, BRIEF, lyrics, SECONDS, SEED)
        for what, a, b in (('stages', asked, model.asked), ('codes', [5, 6, 7], codes), ('DiT texts', dit, format_condition(Condition(**conditions)))):
            if a != b:
                bad += 1
                print(f'DIFFERS, {name}: {what}\n  ComfyUI: {a!r}\n  Mac:     {b!r}')
        print(f'{name}: {len(asked)} stages')
    # VAE Decode Audio divides by 5 deviations where that's over 1; Merge Audio by a peak over 1; then -1 dB.
    for size, peak in ((0.05, None), (0.19, None), (0.4, None)):
        audio = np.random.default_rng(1).normal(0, size, (48000, 2)).astype(np.float32)
        wanted = audio / max(1, audio.std(ddof=1) * 5)
        wanted = wanted / max(1, np.abs(wanted).max()) * 10 ** (-1 / 20)
        if not np.allclose(wanted, make.level(audio), atol=1e-6) or np.abs(make.level(audio)).max() > 0.8913:
            bad += 1
            print('DIFFERS, loudness at', size)
    print('as ComfyUI' if not bad else f'{bad} differences')
    sys.exit(bool(bad))


main()
