# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = []
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Writes the climb, from the stories to the trailer's end, as a score for perform.py: one figure rising
through three bars of chords (the run of stills), stopping on a held note (the clip being made), then
taken up where it stopped and gathering speed over nine bars (the clips) to long notes as the couples come
in. A bar is 3 s. See README.md.

    uv run arrange.py <tune.json> <score.abc>

tune.json: {"key", "from" (the figure's first note), "stories": three chords, "clips": nine chords, "rise"
(semitones a bar they climb), "gather" (the notes to each beat of the clips' bars: 2, 4 or 8), "peak":
[[chord, note]…], a bar each}. "D4" is a note and its octave, "C4" the middle C, and "~" after one ties it
to the next; chords are major or minor, with any bass ("G/D").
"""
import json, re, sys
from pathlib import Path

PITCH = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
SHIFT = {'': 0, '#': 1, 'b': -1}
SHARPS = dict(C=0, G=1, D=2, A=3, E=4, F=-1, Bb=-2, Eb=-3, Ab=-4)


def midi(name):
    letter, sign, octave = re.fullmatch(r'([A-G])([#b]?)(\d)', name).groups()
    return 12 * (int(octave) + 1) + PITCH[letter] + SHIFT[sign]


def tones(chord):
    letter, sign, minor = re.match(r'([A-G])([#b]?)(m?)', chord).groups()
    root = PITCH[letter] + SHIFT[sign]
    return [(root + i) % 12 for i in (0, 3 if minor else 4, 7)]


def ladder(chord, low, high):
    return [p for p in range(low, high) if p % 12 in tones(chord)]


class Bar:
    """Writes a bar's notes as ABC, each note that isn't the key's with its sign."""

    def __init__(self, key, flat):
        count = SHARPS[key]
        self.key = {l: 0 for l in PITCH} | ({l: 1 for l in 'FCGDAEB'[:count]} if count > 0 else {l: -1 for l in 'BEADGCF'[:-count]})
        self.now, self.flat = dict(self.key), flat

    def note(self, pitch, beats):
        length = round(beats * 8)  # L:1/32
        assert abs(length - beats * 8) < .01 and length, beats
        options = [(l, s) for l in PITCH for s in (0, 1, -1) if (PITCH[l] + s) % 12 == pitch % 12]
        letter, sign = min(options, key=lambda o: (self.key[o[0]] != o[1], o[1] == 1 if self.flat else o[1] == -1))
        octave = (pitch - sign) // 12 - 5
        mark = '' if self.now[letter] == sign else {0: '=', 1: '^', -1: '_'}[sign]
        self.now[letter] = sign
        return mark + (letter + ',' * -octave if octave <= 0 else letter.lower() + "'" * (octave - 1)) + str(length)


def walking(chord, low, climb):
    """A bar stepping up through a chord in eighths, from about `low` to `climb` semitones higher."""
    bar = []
    for beat in range(4):
        steps = ladder(chord, round(low + climb * beat / 4), 120)
        bar += [(steps[0], .5), (steps[1 + beat % 2], .5)]
    return chord, bar


ROLLS = {2: None, 4: [0, 1, 2, 1], 8: [0, 1, 2, 3, 4, 3, 2, 1]}


def running(chord, low, climb, parts):
    """The same, rolling up and back, with `parts` notes to each beat."""
    bar = []
    for beat, n in enumerate(parts):
        steps = ladder(chord, round(low + climb * beat / 4), 120)
        bar += [(steps[k], 1 / n) for k in ROLLS[n] or [0, 1 + beat % 2]]
    return chord, bar


def halves(chord, bar):
    """A bar as two at twice the tempo: every note twice as long as written, so as long as before."""
    out, at = [[], []], 0
    for pitch, beats, *tied in bar:
        beats *= 2
        while beats > .001:
            take = min(beats, 4 - at % 4)
            out[int(at // 4)].append((pitch, take, take < beats - .001 or any(tied)))
            at, beats = at + take, beats - take
    return [(chord, out[0]), (chord, out[1])]


def score(tune):
    low, rise = midi(tune['from']), tune['rise']
    stories = [walking(c, low + 4 * n, 4) for n, c in enumerate(tune['stories'])]
    at = low + 4 * len(stories)  # where the figure stopped, and picks up
    last = tune['stories'][-1]
    clips = [running(c, at + rise * n, rise, tune['gather'][n]) for n, c in enumerate(tune['clips'])]
    peak = [(c, [(midi(n.rstrip('~')), 4, n.endswith('~'))]) for c, n in tune['peak']]
    parts = [('verse', stories), ('interlude', [(last, [(ladder(last, at, 120)[0], 4)])]), ('verse', clips[:5]), ('chorus', clips[5:]), ('chorus', peak[:2]), ('outro', peak[2:])]
    # Written at twice the tempo, each bar as two: at 80 bpm Flash plays nothing quicker than sixteenths.
    parts = [(name, [half for bar in section for half in halves(*bar)]) for name, section in parts]
    key = tune['key']
    text = f'X:1\nT:\nM:4/4\nL:1/32\nQ:1/4=160\nV: Vocal clef=treble name="Vocal Melody" snm="Vocal"\nV: Ins clef=treble name="Ins Melody" snm="Inst."\nK:{key}\n'
    for name, section in parts:
        text += f'% {name}\n'
        for i in range(0, len(section), 4):
            group = section[i:i + 4]
            chords, played = '', ''
            for chord, bar in group:
                assert abs(sum(n[1] for n in bar) - 4) < .01, (name, bar)
                write = Bar(key, 'b' in chord or SHARPS[key] < 0)
                chords += f'"{chord}"z32|'
                played += ''.join(write.note(n[0], n[1]) + ('-' if len(n) > 2 and n[2] else '') for n in bar) + '|'
            text += f'V: Vocal\n{chords}\nV: Ins\n{played}\n'
    return text + 'V: Vocal\nZ|\nV: Ins\nZ|\n'


if __name__ == '__main__':
    tune, to = map(Path, sys.argv[1:])
    to.write_text(score(json.loads(tune.read_text())))
