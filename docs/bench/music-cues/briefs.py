# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = ["mlx-audio[music]==0.6.11"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Has ACE Music V1 Flash plan each brief briefs.ts wrote (the plan alone, no music; the Mac, through
mlx-audio), then counts what's in the briefs and the plans. See README.md.

    uv run briefs.py <label>...

Adds `plan_bpm` and `planned` to each line of out/<label>.jsonl that has none yet. The counts are word
searches: a hint of what to listen for, not a verdict.
"""
import json, re, sys
from pathlib import Path

OUT = Path(__file__).parent / 'out'
CHANGE = re.compile(r"\b(shift(s|ed|ing)?|drops? (out|away)|no longer|replac\w+|previous\w*|earlier|stripp\w+ away|gives? way|giving way|sudden\w*|now|return(s|ing)? to|instead of)\b", re.I)
IMAGE = re.compile(r"\b(like (a|an|the|held|ice|\w+ing)|as if|as though|mimic\w*|evok\w+)\b", re.I)
FORCE = re.compile(r"\b(intens\w+|virtuos\w+|aggress\w+|frantic\w*|furious\w*|epic|powerful\w*|driving|relentless\w*|climax\w*|erupt\w*|rapid\w*|fast-paced|explosive\w*)\b", re.I)


def plan(rows):
    from mlx_audio.music.models.ace_music import prompting
    from mlx_audio.music.utils import load_model
    model = load_model('ACE-Music/ACE-Music-V1-Flash')
    for row in rows:
        if 'planned' in row:
            continue
        lyrics = '[Choir - soft, wordless]\nOoh... aah...\nOoh... aah...' if row['vocals'] != 'none' else ''
        chat = prompting.build_chat_prompt(prompting.prepare_user_prompt(row['brief'], lyrics) + '\n\n# Reference\nnone\nuse_abc: true')
        ids = list(model._sample(chat, 'plan', seed=row['seed'] * 100 + row['frame'], limit=1024))
        text, _ = prompting.extract_cot(model.tokenizer.decode(ids, skip_special_tokens=False))
        try:
            meta = prompting.parse_cot_metadata(text)
        except (TypeError, ValueError):
            meta = {}
        row.update(plan_bpm=meta.get('bpm'), planned=meta.get('caption') or '')


def share(rows, test):
    return f'{sum(map(test, rows))} of {len(rows)}'


for label in sys.argv[1:]:
    file = OUT / f'{label}.jsonl'
    rows = [json.loads(line) for line in file.read_text().splitlines()]
    plan(rows)
    file.write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in rows))
    quiet = [r for r in rows if r['energy'] in ('calm', 'restrained')]
    slow = [r for r in quiet if r['tempo'] == 'slow']
    loud = [r for r in rows if r['energy'] in ('building', 'intense')]
    mean = lambda rs: round(sum(len(FORCE.findall(r['planned'])) for r in rs) / max(1, len(rs)), 2)
    print(f'\n== {label}: {len(rows)} briefs, {round(sum(len(r["brief"].split()) for r in rows) / len(rows))} words each')
    print('brief tells a change:', share(rows, lambda r: bool(CHANGE.search(r['brief']))))
    print('brief has an image:  ', share(rows, lambda r: bool(IMAGE.search(r['brief']))))
    print('brief names someone: ', share(rows, lambda r: bool(r['names'])), '| says BPM:', share(rows, lambda r: bool(re.search(r'\bbpm\b|beats per', r['brief'], re.I))))
    print('quiet brief, forceful words in it:', share(quiet, lambda r: bool(FORCE.search(r['brief']))))
    print('quiet brief, plan with 2+ forceful words:', share(quiet, lambda r: len(FORCE.findall(r['planned'])) > 1), '| mean', mean(quiet), '| loud briefs mean', mean(loud), f'({len(loud)})')
    print('quiet and slow, planned over 100 BPM:', share(slow, lambda r: (r['plan_bpm'] or 0) > 100))
