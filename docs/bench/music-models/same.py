# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = ["mlx-audio[music]==0.6.11", "soundfile"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
The same music on both machines, as near as the tools allow: ACE Music V1 Flash through mlx-audio (the
Mac) and through ComfyUI (the PC), each given the same plan and the same score. See README.md.

    uv run same.py write mac            # plans and scores for two briefs, by the Mac's Flash
    uv run same.py write pc             # two more, by the PC's, so neither machine's are favoured
    uv run same.py play mac             # every piece, two takes each: to out/same/
    uv run same.py play pc

Each is rendered as the app does it: python/music/make.py's parts, and its ComfyUI workflow's nodes.
The first round (2026-12-15) also had the Mac rendering in mlx-audio's own windows, before make.py
rendered the whole track at once, and gave the PC the score without its last line break.

What still differs: the audio codes and the last step's noise, as MLX and PyTorch draw different random
numbers from one seed, the language model's 8-bit build, and the DiT (whole here, 8-bit in ComfyUI's checkpoint). So each machine plays each piece twice: a
difference between machines counts only where it's more than between one machine's two takes.
"""
import json, sys, time, urllib.parse, urllib.request
from pathlib import Path

PC = 'http://192.168.50.85:8188'
OUT = Path(__file__).parent / 'out' / 'same'
BRIEFS = {
    'tavern': ('mac', 'A wary, tired folk piece for a rain-soaked harbour tavern: a lone fiddle plays a slow melody, a low cello beneath it, and a soft squeezebox joins partway. Quiet, close and a little warm.'),
    'chase': ('mac', 'Fear and urgency in a dark harbour alley: fast, driving low strings and hand drums, a fiddle in short, sharp phrases, the tension never letting go.'),
    'letter': ('pc', 'A tender, hesitant chamber piece: a soft piano plays a simple melody with long pauses, and a cello answers it, low and warm. It stays quiet to the end.'),
    'market': ('pc', 'A lively folk dance for a crowded night market: plucked strings and a wooden flute share a bright tune over light hand drums, unhurried and good-humoured.'),
}
SECONDS = 60


def comfy(path, body=None):
    request = urllib.request.Request(PC + path, json.dumps(body).encode() if body else None, {'content-type': 'application/json'})
    with urllib.request.urlopen(request, timeout=60) as r:
        return r.read()


def run(graph):
    """Runs a graph on the PC's ComfyUI and returns its outputs."""
    pid = json.loads(comfy('/prompt', {'prompt': graph}))['prompt_id']
    while True:
        done = json.loads(comfy(f'/history/{pid}')).get(pid)
        if done:
            if done['status']['status_str'] != 'success':
                raise RuntimeError(json.dumps(done['status'])[:800])
            return done['outputs']
        time.sleep(1)


LOADER = {'ckpt': {'class_type': 'CheckpointLoaderSimple', 'inputs': {'ckpt_name': 'ace_music_v1_flash_int8_convrot.safetensors'}}}


def mac_model():
    from mlx_audio.music.utils import load_model
    return load_model('ACE-Music/ACE-Music-V1-Flash')


def write(machine):
    OUT.mkdir(parents=True, exist_ok=True)
    model = mac_model() if machine == 'mac' else None
    for name, (by, brief) in BRIEFS.items():
        if by != machine:
            continue
        if model:
            from mlx_audio.music.models.ace_music.config import GenerationRequest
            _, _, said = model._plan(GenerationRequest(prompt=brief, lyrics='', duration=SECONDS, steps=15, seed=1, guidance=1.0, generate_score=True, score=None, language=None, progress_callback=None))
            plan, score = said['plan'], said['score']
        else:
            out = run({**LOADER,
                       'abc': {'class_type': 'AceMusicFlashGenerateABC', 'inputs': {'clip': ['ckpt', 1], 'caption': brief, 'lyrics': '', 'duration': SECONDS, 'seed': 1, 'max_abc_tokens': 8192, 'plan_mode': 'generate'}},
                       'score': {'class_type': 'PreviewAny', 'inputs': {'source': ['abc', 0]}},
                       'plan': {'class_type': 'PreviewAny', 'inputs': {'source': ['abc', 1]}}})
            plan, score = out['plan']['text'][0], out['score']['text'][0]
        plan = plan.replace('<think>', '').replace('</think>', '').strip()
        score = score.replace('<abc>', '').replace('</abc>', '').strip()
        (OUT / f'{name}.json').write_text(json.dumps(dict(by=by, brief=brief, plan=plan, score=score), indent=1))
        print(name, 'by', by, '|', len(score), 'characters of score |', plan.replace('\n', ' ')[:160], flush=True)


def play_mac(model, piece, seed, path):
    """make.py's `compose` and what follows it, with the plan and score given rather than written."""
    import importlib.util
    import mlx.core as mx, numpy as np, soundfile
    spec = importlib.util.spec_from_file_location('make', Path(__file__).parents[3] / 'python/music/make.py')
    make = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(make)
    write = make.write

    def given(model, text, stage, *args, **options):
        if stage == 'music':
            return write(model, text, stage, *args, **options)
        return model.tokenizer.encode(f"<think>\n{piece['plan']}\n</think>" if stage == 'plan' else piece['score'] + '\n</abc>', add_special_tokens=False)

    make.write = given
    codes, conditions, _ = make.compose(model, piece['brief'], '', SECONDS, seed)
    latent, _ = model.dit.generate(codes, conditions, mx.zeros((0, 128)), seed=seed, redo=0, steps=make.STEPS, scale=1.0, full_context=True)
    soundfile.write(path, make.level(np.asarray(model.decoder.decode(latent))), model.sample_rate)


def play_pc(piece, seed, path):
    out = run({**LOADER,
               'text': {'class_type': 'TextEncodeAceMusicFlash', 'inputs': {'clip': ['ckpt', 1], 'caption': piece['brief'], 'lyrics': '', 'duration': SECONDS, 'seed': seed, 'use_abc': False, 'plan_mode': 'use supplied plan', 'plan_mode.plan': piece['plan'], 'abc': piece['score'] + '\n'}},
               'negative': {'class_type': 'ConditioningZeroOut', 'inputs': {'conditioning': ['text', 0]}},
               'latent': {'class_type': 'EmptyAceMusicFlashLatentAudio', 'inputs': {'seconds': ['text', 1], 'batch_size': 1}},
               'sample': {'class_type': 'KSampler', 'inputs': {'model': ['ckpt', 0], 'seed': seed, 'steps': 15, 'cfg': 1.0, 'sampler_name': 'ab3', 'scheduler': 'simple', 'positive': ['text', 0], 'negative': ['negative', 0], 'latent_image': ['latent', 0], 'denoise': 1.0}},
               'decode': {'class_type': 'VAEDecodeAudio', 'inputs': {'samples': ['sample', 0], 'vae': ['ckpt', 2]}},
               'fit': {'class_type': 'AudioMerge', 'inputs': {'audio1': ['decode', 0], 'audio2': ['decode', 0], 'merge_method': 'mean'}},
               'level': {'class_type': 'AudioAdjustVolume', 'inputs': {'audio': ['fit', 0], 'volume': -1}},
               'out': {'class_type': 'PreviewAudio', 'inputs': {'audio': ['level', 0]}}})
    path.write_bytes(comfy('/view?' + urllib.parse.urlencode(out['out']['audio'][0])))


def play(machine):
    model = mac_model() if machine == 'mac' else None
    for name in BRIEFS:
        piece = json.loads((OUT / f'{name}.json').read_text())
        for seed in (1, 2):
            path, start = OUT / f'{name}-{machine}-s{seed}.flac', time.perf_counter()
            play_mac(model, piece, seed, path) if model else play_pc(piece, seed, path)
            print(path.name, round(time.perf_counter() - start, 1), 's', flush=True)


if __name__ == '__main__':
    {'write': write, 'play': play}[sys.argv[1]](sys.argv[2])
