# /// script
# requires-python = ">=3.15,<3.16"
# dependencies = ["mlx-audio[music]==0.6.11", "soundfile"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Has ACE Music V1 Flash plan each Cue taste.ts wrote, at three seeds, the plan alone, by make.py's own
part, and counts where each taste is kept: in the Score, the brief and the plan. See README.md.

    uv run taste.py
"""
import importlib.util, json, re
from pathlib import Path

HERE = Path(__file__).parent
CHOIR = '[Choir - soft, wordless]\nOoh... aah...\nOoh... aah...'  # server/music/aceMusicFlash.ts
PIANO, STRINGS = r'\bpianos?\b', r'\b(strings?|violins?|violas?|cellos?|fiddles?|contrabass|double bass)\b'
ELECTRONIC, DRUMS = r'\b(synth\w*|electronic\w*|arpeggiator|drum machine)\b', r'\b(drums?|percussi\w+|timpani|taiko|cymbals?)\b'
# What a text must have, and must not, to keep each taste.
KEEPS = {
    'only piano, no strings': (PIANO, STRINGS),
    'orchestral, no electronic instruments, ambience over melody': (r'\b(orchestr\w+|strings?)\b', ELECTRONIC),
    'synthwave, electronic': (ELECTRONIC, None),
    'no drums or percussion': (None, DRUMS),
}
# "no strings", "without drums": said to be left out, not there.
NOT = re.compile(r"\b(no|without|free of|absence of|devoid of|lacks?|lacking|avoids?|avoiding)\b[^.;,]*", re.I)


def kept(text, taste):
    has, hasnt = KEEPS[taste]
    text = NOT.sub('', text)
    return (not has or bool(re.search(has, text, re.I))) and (not hasnt or not re.search(hasnt, text, re.I))


file = HERE / 'out' / 'taste.jsonl'
rows = [json.loads(line) for line in open(file)]
if any('plans' not in r for r in rows):
    spec = importlib.util.spec_from_file_location('make', HERE.parents[2] / 'python/music/make.py')
    make = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(make)
    from mlx_audio.music.models.ace_music import prompting
    model = make.load()
    for row in rows:
        chat = prompting.build_chat_prompt(prompting.prepare_user_prompt(row['brief'], '' if row['vocals'] == 'none' else CHOIR) + '\n\n# Reference\nnone\nuse_abc: true')
        row['plans'] = [make.plan(model, chat, 60, seed)[1].get('caption') or '' for seed in (1, 2, 3)]
    file.write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in rows))
print(f'{"taste":62}{"when":7}Score  brief  plans   (the same moments with no taste: brief, plans)')
for taste in KEEPS:
    plain = [r for r in rows if not r['taste']]
    for when in ('start', 'later'):
        mine = [r for r in rows if r['taste'] == taste and r['when'] == when]
        count = lambda rs: (sum(kept(r['brief'], taste) for r in rs), sum(kept(p, taste) for r in rs for p in r['plans']))
        score = sum(kept(', '.join([r['score']['genre'], *r['score']['palette']]), taste) for r in mine)
        b, p = count(mine)
        print(f'{taste:62}{when:7}{score if when == "start" else "-"}/{len(mine)}    {b}/{len(mine)}    {p}/{3 * len(mine)}    ({count(plain)[0]}/{len(plain)}, {count(plain)[1]}/{3 * len(plain)})')
