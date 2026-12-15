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
by ending it; loading takes under 3 s. Measured 2026-12-15 (docs/bench/music-models/README.md).

The model writes its own plan from the brief (a caption, tempo, key and metre), then a score, then
the music. Without lyrics it's an instrumental. The seconds are the longest it may be.

It does each step as ComfyUI's nodes do (server/music/comfyui/workflows/ace-music-v1-flash.json), so a
brief is treated alike on either: the same text to each part of the model, the same sampling, the
whole track rendered at once, the same loudness. mlx-audio's own `generate` differs in each of those
(it streams, in windows of 30.7 s; it puts the length into the finished plan, where the model should
write on from it; it tells the DiT "[Instrumental]" for no lyrics), and ComfyUI's way is the model's
own program's for the last two. So this calls the model's parts itself, which a new mlx-audio may
change: docs/bench/music-models/parity.py checks the texts against what ComfyUI sends.

Prints one line of JSON: the plan, as the model wrote it, the track's real length, and how long it
took. While it works, stderr has its progress ("Progress 250/1500."), by the music written so far.

The weights (10.5 GB) come from Hugging Face the first time they're needed: it says "Downloading
ACE Music V1 Flash" on stderr, then "Downloaded". `--download` fetches them ahead of time and exits.
"""
import argparse
import json
import math
import re
import sys
import time

from huggingface_hub import try_to_load_from_cache
from mlx_audio.music.utils import load_model

REPO = 'ACE-Music/ACE-Music-V1-Flash'
STEPS = 15
# The tokens the plan, then the score, may take.
PLAN_TOKENS, SCORE_TOKENS = 1024, 8192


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
    # The plan and the score are short next to the music, and so is rendering it once it's written.
    say(f'Progress {done}/{total}.')


def write(model, text, stage, seed, limit, **options):
    """What the language model writes after `text` in a stage, as token ids."""
    return list(model._sample(text, stage, seed=seed, limit=limit, **options))


def plan(model, chat, seconds, seed):
    """
    The model's plan, with the length asked for: a plan that says another is cut there, and the model
    writes on from the right one, so the key and metre it picks after it fit.
    """
    from mlx_audio.music.models.ace_music import prompting

    length = f'duration: {seconds:.15g}'
    decode = lambda ids: model.tokenizer.decode(ids, skip_special_tokens=False)
    for attempt in range(5):
        start = prompting.cot_retry_seed(seed, attempt)
        text = decode(write(model, chat, 'plan', start, PLAN_TOKENS))
        said = re.search(r'(?m)^duration:.*$', text)
        if text.endswith('</think>') and (said is None or said[0] != length):
            cut = said or re.search(r'(?m)^(keyscale|language|timesignature):|</think>', text)
            kept = text[:cut.start()] + length + '\n'
            text = kept + decode(write(model, chat + kept, 'plan', start, PLAN_TOKENS))
        try:
            if not text.endswith('</think>'):
                raise ValueError("The model didn't finish its plan")
            return text, prompting.parse_cot_metadata(text)
        except (TypeError, ValueError):
            if attempt == 4:
                raise


def compose(model, brief, lyrics, seconds, seed, on_progress=None):
    """The music, as audio codes; the conditions the DiT renders them under; and the plan."""
    from mlx_audio.music.models.ace_music import prompting

    user = prompting.prepare_user_prompt(brief, lyrics) + '\n\n# Reference\nnone\nuse_abc: '
    chat = prompting.build_chat_prompt(user + 'true')
    text, meta = plan(model, chat, seconds, seed)
    score = model.tokenizer.decode(write(model, f'{chat}{text}\n<abc>\n', 'abc', seed, SCORE_TOKENS),
                                   skip_special_tokens=False)
    score, closed, _ = score.partition('</abc>')
    if not closed:
        # It ran to its limit: keep its whole bars, or go without.
        score = prompting.completed_abc_prefix(score)
        score = score and score + '\n'
    prefix = (f'{chat}{text}\n<abc>\n{score}</abc>' if score
              else prompting.build_chat_prompt(user + 'false') + text)
    # Its seed is the next one, so it doesn't draw as the plan did.
    codes = [token - model.first for token in write(
        model, prefix + '\n\n', 'music', seed + 1, math.floor(seconds * 25), progress=on_progress)]
    if len(codes) < 2:
        raise RuntimeError('The model wrote no music')
    language = str(meta.get('language') or '').split(',')[0].strip()
    if language.lower() in ('', 'unknown', 'und', 'zxx', 'none', 'null', 'n/a'):
        language = 'en'  # Only for lyrics with words: without, it's said to have none.
    conditions = {
        'caption': meta.get('caption') or brief,
        'lyrics': lyrics,
        'duration_seconds': seconds,
        'bpm': meta.get('bpm'),
        'timesignature': meta.get('timesignature'),
        'keyscale': meta.get('keyscale'),
        'vocal_language': language,
    }
    return codes, conditions, text


def level(audio):
    """
    The audio at the loudness ComfyUI's nodes give it (VAE Decode Audio, Merge Audio, Adjust Audio
    Volume): a loud track is turned down as a whole, to an average, then so no peak is past full
    scale, where it would be cut flat and crackle (by 3 dB, heard 2026-12-15), then 1 dB more.
    """
    audio = audio / max(1.0, float(audio.std(ddof=1)) * 5)
    audio = audio / max(1.0, float(abs(audio).max()))
    return audio * 10 ** (-1 / 20)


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

    import mlx.core as mx
    import numpy as np
    import soundfile

    start = time.perf_counter()
    model = load()
    loaded = time.perf_counter()
    codes, conditions, written = compose(model, args.brief, args.lyrics, args.seconds, args.seed, progress)
    latent, _ = model.dit.generate(codes, conditions, mx.zeros((0, 128)), seed=args.seed, redo=0,
                                   steps=STEPS, scale=1.0, full_context=True)
    audio = level(np.asarray(model.decoder.decode(latent)))
    soundfile.write(args.out, audio, model.sample_rate, format='FLAC')
    print(json.dumps({
        'plan': written,
        'seconds': round(len(audio) / model.sample_rate, 2),
        'loaded': round(loaded - start, 1),
        'took': round(time.perf_counter() - loaded, 1),
        'peakGb': round(mx.get_peak_memory() / 1e9, 1),
    }))


if __name__ == '__main__':
    main()
