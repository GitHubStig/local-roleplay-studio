# /// script
# requires-python = ">=3.12,<3.14"
# dependencies = ["mido", "numpy", "pedalboard", "tinysoundfont"]
#
# [tool.uv]
# # tinysoundfont asks for pyaudio to play live, which needs PortAudio on the machine; only its
# # rendering is used here, so pyaudio is left out.
# override-dependencies = ["pyaudio ; python_version < '0'"]
# ///
"""
The trailer's piece (docs/showcase-plans.md, stage 8), written note by note: a piano melody over a
pipe organ's chords and a deep held pedal, strings in the swells, in E minor, with First Step's
course (measured 2026-12-09): hushed, a long swell, a sudden drop to the piano alone, a bigger swell
to the full organ, then a warm E major chord ringing out. The tune and chords are our own.

  uv run python/trailer-music/make.py [name]

writes into `trailer/assets/music/piece/` (gitignored):
  <name>.mid          the notes, a track per instrument, for GarageBand (drag it in; each track
                      becomes an instrument: Grand Piano, an organ, strings), with each track's
                      swell as expression (CC 11)
  <name>-preview.wav  a rough preview through the GeneralUser GS bank (`trailer/assets/music/
                      sounds/`) and a large reverb, to check the notes and the build, not the sound

Not used any more: ACE Music V1 Flash played the trailer's piece (docs/bench/trailer-music), and the bank
and the drafts were deleted on 2026-12-17. Put the bank back there before running this.
"""
import sys
from pathlib import Path

import mido
import numpy as np
import pedalboard
import tinysoundfont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'trailer/assets/music/piece'
BANK = ROOT / 'trailer/assets/music/sounds/GeneralUser-GS.sf2'
NAME = sys.argv[1] if len(sys.argv) > 1 else 'theme'

BPM = 66
TICKS = 480
BAR = 4  # beats

NOTE = {n: i for i, n in enumerate('C C# D D# E F F# G G# A A# B'.split())}


def p(name: str) -> int:
    """'E4' → 64: a note's MIDI number."""
    return 12 * (int(name[-1]) + 1) + NOTE[name[:-1]]


# The chords, a bar each: (organ notes, the pedal under them). The E pedal holds in the quiet parts,
# for the weight First Step has below 60 Hz; the roots move under the swells.
CHORDS = {
    'Em': ['E3', 'G3', 'B3', 'E4'],
    'Cmaj7': ['E3', 'G3', 'B3', 'C4'],
    'C': ['E3', 'G3', 'C4', 'E4'],
    'Am7': ['E3', 'G3', 'A3', 'C4'],
    'Am': ['E3', 'A3', 'C4', 'E4'],
    'G': ['D3', 'G3', 'B3', 'D4'],
    'D': ['D3', 'F#3', 'A3', 'D4'],
    'B': ['D#3', 'F#3', 'B3', 'D#4'],
    'E': ['E3', 'G#3', 'B3', 'E4'],
}
ROOTS = {'Em': 'E', 'Cmaj7': 'C', 'C': 'C', 'Am7': 'A', 'Am': 'A', 'G': 'G', 'D': 'D', 'B': 'B', 'E': 'E'}

# The melody, a bar at a time: (note or None for a rest, beats).
M = {
    'rise': [('G4', 1), ('B4', 1), ('E5', 2)],
    'fall': [('D5', 1), ('C5', 1), ('B4', 2)],
    'step': [('B4', 1), ('A4', 1), ('G4', 2)],
    'rest': [('F#4', 3), (None, 1)],
    'reach': [('G4', 1), ('B4', 1), ('E5', 1.5), ('F#5', 0.5)],
    'peak': [('G5', 2), ('E5', 2)],
    'sigh': [('C5', 1), ('B4', 1), ('A4', 2)],
    'lead': [('B4', 2), ('D#5', 2)],
    'open': [(None, 1), ('G4', 1), ('B4', 1), ('E5', 1)],
    'home': [('E4', 4)],
    'held': [('B4', 1), ('G#4', 1), ('E4', 2)],
    'ring': [(None, 4)],
}

# v2's hook (the owner, 2026-12-09: v1's tune "not catchy or relatable"): one two-bar fall answered
# by a two-bar rise, repeated over the chords so the same notes change colour under them.
M.update({
    'fall1': [('E5', 3), ('D5', 1)],
    'fall2': [('B4', 4)],
    'rise1': [('E5', 3), ('F#5', 1)],
    'rise2': [('G5', 4)],
    'end1': [('E5', 3), ('D5', 1)],
    'end2': [('E5', 4)],
    'none': [(None, 4)],
})

# The course, a bar each: (chord, melody, piano loudness 0-127, piano in octaves, organ's swell,
# strings' swell, the pedal's own note or None). Swells are expression (CC 11), 0-127, ramped
# across the bar from the last.
COURSE = [
    # Hushed: the organ alone under the first statement of the tune.
    ('Em', 'open', 52, False, 50, 0, 'E'),
    ('Cmaj7', 'fall', 50, False, 52, 0, 'E'),
    ('Am7', 'sigh', 50, False, 54, 0, 'E'),
    ('Em', 'home', 46, False, 56, 0, 'E'),
    # The long swell: the tune in full, the organ growing, strings rising under it.
    ('Em', 'rise', 60, False, 62, 0, None),
    ('C', 'fall', 62, False, 68, 10, None),
    ('G', 'step', 64, False, 74, 30, None),
    ('D', 'rest', 64, False, 80, 45, None),
    ('Em', 'reach', 72, False, 88, 60, None),
    ('C', 'peak', 78, False, 96, 75, None),
    ('Am', 'sigh', 80, False, 104, 88, None),
    ('B', 'lead', 84, False, 110, 96, None),
    # The drop: the piano alone, softly.
    ('Em', 'rise', 48, False, 0, 0, None),
    ('C', 'fall', 44, False, 0, 0, None),
    # The bigger swell: the tune in octaves over the full organ, to the height.
    ('Em', 'rise', 70, True, 70, 40, 'E'),
    ('C', 'fall', 76, True, 80, 60, None),
    ('G', 'step', 82, True, 92, 76, None),
    ('D', 'rest', 86, True, 104, 90, None),
    ('Am', 'sigh', 94, True, 114, 104, None),
    ('C', 'peak', 104, True, 122, 116, None),
    ('B', 'lead', 112, True, 127, 127, None),
    # It breaks off; the tune once more, gently, and E major rings out and fades.
    ('Cmaj7', 'rise', 54, False, 70, 50, 'E'),
    ('E', 'held', 50, False, 80, 60, 'E'),
    ('E', 'ring', 0, False, 0, 0, 'E'),
]


# v2: the organ ticks in eighths (an ostinato) as the background; the piano's hook over Em - C - G - D.
def hooked(loop: list[str], hook: list[str]):
    return (
        # Hushed: the ticking alone over the pedal, then the hook comes in.
        [('Em', 'none', 0, False, 46, 0, 'E'), ('C', 'none', 0, False, 50, 0, 'E')]
        + [(loop[i], hook[i], 56, False, 54, 0, 'E') for i in range(4)]
        # The long swell: the hook twice, the ticking growing, the held chords rising.
        + [(loop[i % 4], hook[i % 4], 62 + 3 * i, False, 60 + 6 * i, 0 if i < 2 else 12 * (i - 1), None) for i in range(8)]
        # The drop: the piano's hook alone.
        + [(loop[i], hook[i], 46, False, 0, 0, None) for i in range(4)]
        # The bigger swell: the hook in octaves over everything, to the height.
        + [(loop[i % 4], hook[i % 4], 74 + 5 * i, True, 70 + 8 * i, 40 + 12 * i, 'E' if i == 0 else None) for i in range(8)]
        # It breaks off; the hook's end once, gently, and E major rings out and fades.
        + [('Cmaj7', 'end1', 54, False, 60, 50, 'E'), ('E', 'end2', 50, False, 70, 60, 'E'), ('E', 'ring', 0, False, 0, 0, 'E')]
    )


COURSE_V2 = hooked(['Em', 'C', 'G', 'D'], ['fall1', 'fall2', 'rise1', 'rise2'])
# v3 (the owner, 2026-12-09: v2 "a tad sad"): the loop starts on its major chords, so the hook's
# first notes land bright, and the answer leaps up to an open B rather than settling on the minor G.
M['lift'] = [('B5', 4)]
COURSE_V3 = hooked(['C', 'G', 'D', 'Em'], ['fall1', 'fall2', 'rise1', 'lift'])
# v4 (the owner, 2026-12-09: strings and choir under it, "nice"; v3's melody not; the piano "kinda
# loud"): three hooks to pick from by ear, over C - G - D - Em, the piano softer.
M.update({
    # Climb: each phrase goes up its chord and arrives higher; hopeful, setting out.
    'climb1': [('E4', 1), ('G4', 1), ('C5', 2)],
    'climb2': [('B4', 3), ('A4', 1)],
    'climb3': [('F#4', 1), ('A4', 1), ('D5', 2)],
    'climb4': [('E5', 4)],
    # Long tones: six notes, wide and slow, a held breath.
    'long1': [('E5', 2), ('G5', 2)],
    'long2': [('D5', 4)],
    'long3': [('F#5', 2), ('A5', 2)],
    'long4': [('G5', 4)],
    # Lilt: one rhythm (long, short, long) in every phrase, so it sticks.
    'lilt1': [('E5', 1.5), ('D5', 0.5), ('E5', 2)],
    'lilt2': [('G5', 1.5), ('F#5', 0.5), ('D5', 2)],
    'lilt3': [('A4', 1.5), ('B4', 0.5), ('D5', 2)],
    'lilt4': [('B4', 1.5), ('A4', 0.5), ('B4', 2)],
})
# v5 (2026-12-09, from First Step's traits measured by Basic Pitch, statistics only: a moving figure
# of ~1.4 notes a second, 60% leaps of a fourth or more, two thirds on the home chord's E-G-B, an
# occasional long note): the piano leaps around E-G-B with a long note each bar, the chords moving
# under it, so the same notes change colour.
M.update({
    'fig1': [('E4', 0.5), ('B4', 0.5), ('E5', 0.5), ('G5', 1.5), ('B4', 1)],
    'fig2': [('G4', 0.5), ('D5', 0.5), ('G5', 0.5), ('B5', 1.5), ('E5', 1)],
    'fig3': [('F#4', 0.5), ('B4', 0.5), ('E5', 0.5), ('A5', 1.5), ('B4', 1)],
    'fig4': [('E4', 0.5), ('G4', 0.5), ('B4', 0.5), ('E5', 2.5)],
})
HOOKS = {name: [f'{name}{i}' for i in range(1, 5)] for name in ('climb', 'long', 'lilt', 'fig')}
# The piano's notes played softer than the course says, which GarageBand hears too.
PIANO_GAIN = 1.0

# The ticking: each chord's four notes, low to high, played in eighths in this order.
TICK = [0, 2, 1, 2, 3, 2, 1, 2]

CHANNELS = {'piano': 0, 'organ': 1, 'pedal': 2, 'strings': 3}
# What plays under the piano (the owner, 2026-12-09: other than the organ?): the ticking (channel
# 'organ'), the deep pedal and the held chords ('strings'), as General MIDI programs, their names for
# the tracks, and their levels in the preview. The low pedal stays the organ's: the bank's double bass
# gave nothing below 60 Hz, where First Step has a quarter of its sound (2026-12-09).
ACCOMPANIMENTS = {
    'organ': {'organ': (19, 'Organ', 0.55), 'pedal': (19, 'Organ pedal', 0.8), 'strings': (49, 'Strings', 0.5)},
    'strings': {'organ': (48, 'Strings, short', 0.5), 'pedal': (19, 'Low pedal', 0.7), 'strings': (49, 'Strings, held', 0.55)},
    'choir': {'organ': (46, 'Harp', 0.6), 'pedal': (19, 'Low pedal', 0.7), 'strings': (52, 'Choir', 0.6)},
    'strings-choir': {'organ': (48, 'Strings, short', 0.5), 'pedal': (19, 'Low pedal', 0.7), 'strings': (52, 'Choir', 0.6)},
}
SOUNDS = {'piano': (0, 'Piano', 1.0), **ACCOMPANIMENTS['organ']}


def events(course, ticking: bool):
    """Every note and swell, as (beat, channel, kind, a, b): kind 'on'/'off' (note, velocity) or
    'cc' (control, value)."""
    out = []
    swell = {'organ': 50, 'pedal': 50, 'strings': 0}
    for bar, (chord, tune, loud, octaves, organ, strings, pedal) in enumerate(course):
        start = bar * BAR
        last = bar == len(course) - 1
        # The tune.
        beat = start
        for note, length in M[tune]:
            if note:
                for n in [p(note)] + ([p(note) - 12] if octaves else []):
                    out += [(beat, 0, 'on', n, round(loud * PIANO_GAIN)), (beat + length * 0.98, 0, 'off', n, 0)]
            beat += length
        # The organ's chord and the strings an octave up, held the whole bar (the last bar's E major
        # rings on from the one before, so nothing new starts in it).
        if not last:
            ring = 2 if course[bar + 1][1] == 'ring' else 1
            notes = CHORDS[chord]
            if organ and ticking and ring == 1:
                for k, i in enumerate(TICK):
                    for n in [p(notes[i])] + ([p(notes[i]) + 12] if octaves else []):
                        out += [(start + k / 2, 1, 'on', n, 80), (start + k / 2 + 0.45, 1, 'off', n, 0)]
            for n in notes:
                if organ and not (ticking and ring == 1):
                    out += [(start, 1, 'on', p(n), 80), (start + BAR * ring, 1, 'off', p(n), 0)]
                if strings:
                    out += [(start, 3, 'on', p(n) + 12, 80), (start + BAR * ring, 3, 'off', p(n) + 12, 0)]
            if organ:
                low = p((pedal or ROOTS[chord]) + '1')
                out += [(start, 2, 'on', low, 90), (start, 2, 'on', low + 12, 80),
                        (start + BAR * ring, 2, 'off', low, 0), (start + BAR * ring, 2, 'off', low + 12, 0)]
        # Swells, ramped across the bar in eighth beats; a drop to nothing is at once, as a cut.
        target = {'organ': organ, 'pedal': organ, 'strings': strings}
        for name, to in target.items():
            frm = swell[name]
            if to == 0 or frm == 0:
                out.append((start, CHANNELS[name], 'cc', 11, to))
            else:
                for k in range(8):
                    out.append((start + k * BAR / 8, CHANNELS[name], 'cc', 11, round(frm + (to - frm) * (k + 1) / 8)))
            swell[name] = to
    # The fade over the last two bars.
    end = len(course) * BAR
    for name in ('organ', 'pedal', 'strings'):
        for k in range(17):
            out.append((end - 2 * BAR + k * BAR / 8, CHANNELS[name], 'cc', 11, round(80 * (1 - k / 16))))
    return sorted(out, key=lambda e: (e[0], e[2] != 'cc', e[2] == 'on'))


def write_midi(evs, path: Path):
    mid = mido.MidiFile(ticks_per_beat=TICKS)
    meta = mido.MidiTrack()
    meta += [mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM)), mido.MetaMessage('time_signature', numerator=4, denominator=4),
             mido.MetaMessage('key_signature', key='Em')]
    mid.tracks.append(meta)
    for name, ch in CHANNELS.items():
        track = mido.MidiTrack()
        track += [mido.MetaMessage('track_name', name=SOUNDS[name][1]),
                  mido.Message('program_change', channel=ch, program=SOUNDS[name][0]),
                  mido.Message('control_change', channel=ch, control=7, value=100)]
        now = 0
        for beat, c, kind, a, b in evs:
            if c != ch:
                continue
            t = round(beat * TICKS)
            msg = (mido.Message('note_on', channel=c, note=a, velocity=b) if kind == 'on' else
                   mido.Message('note_off', channel=c, note=a, velocity=0) if kind == 'off' else
                   mido.Message('control_change', channel=c, control=a, value=b))
            track.append(msg.copy(time=t - now))
            now = t
        mid.tracks.append(track)
    mid.save(path)


def preview(evs, path: Path):
    """The notes through the bank, then a large hall's reverb, as a cathedral would add."""
    sr = 44100
    synth = tinysoundfont.Synth(samplerate=sr, gain=-6)
    bank = synth.sfload(str(BANK))
    for name, ch in CHANNELS.items():
        synth.program_select(ch, bank, 0, SOUNDS[name][0])
        synth.control_change(ch, 7, round(100 * SOUNDS[name][2]))
    chunks, now = [], 0.0
    sec = 60 / BPM
    for beat, ch, kind, a, b in evs + [(evs[-1][0] + 4, 0, 'cc', 1, 0)]:
        at = beat * sec
        if at > now:
            n = int(round((at - now) * sr))
            chunks.append(np.frombuffer(synth.generate(n), dtype=np.float32).copy())
            now += n / sr
        if kind == 'on':
            synth.noteon(ch, a, b)
        elif kind == 'off':
            synth.noteoff(ch, a)
        else:
            synth.control_change(ch, a, b)
    audio = np.concatenate(chunks).reshape(-1, 2).T
    hall = pedalboard.Pedalboard([pedalboard.Reverb(room_size=0.92, damping=0.35, wet_level=0.38, dry_level=0.7, width=1.0)])
    audio = hall(audio, sr)
    audio = audio / max(1e-9, np.abs(audio).max()) * 0.89
    with pedalboard.io.AudioFile(str(path), 'w', sr, 2) as f:
        f.write(audio.astype(np.float32))


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    # theme-v1, theme-v2, theme-v3-<accompaniment>, theme-v4-<hook> (strings and choir), theme-v5
    # (the leaping figure over held strings and choir), or theme-v6-<melody instrument>: v4's long
    # tones on a sustained instrument (the owner, 2026-12-09: "maybe piano is not the right instrument";
    # First Step has almost no struck notes), over strings and choir.
    version = NAME.split('-')[1]
    accompaniment = {'v3': NAME.split('-', 2)[-1], 'v4': 'strings-choir', 'v5': 'strings-choir', 'v6': 'strings-choir'}.get(version, 'organ')
    SOUNDS.update(ACCOMPANIMENTS[accompaniment])
    if version == 'v6':
        melody = {'organ': (19, 'Organ, melody', 0.8), 'strings': (49, 'Strings, melody', 0.9), 'horn': (60, 'French horn', 0.9)}
        # theme-v6-<instrument>[-<hook>]: the long tones unless another of v4's hooks is named.
        parts = NAME.split('-')
        SOUNDS['piano'] = melody[parts[2]]
        course, ticking = hooked(['C', 'G', 'D', 'Em'], HOOKS[parts[3] if len(parts) > 3 else 'long']), True
    elif version == 'v5':
        PIANO_GAIN = 0.75
        SOUNDS.update({'organ': (49, 'Strings, held', 0.5), 'strings': (52, 'Choir', 0.6)})
        course, ticking = hooked(['C', 'G', 'D', 'Em'], HOOKS['fig']), False
    elif version == 'v4':
        PIANO_GAIN = 0.75
        course, ticking = hooked(['C', 'G', 'D', 'Em'], HOOKS[NAME.split('-')[2]]), True
    else:
        course, ticking = {'v1': (COURSE, False), 'v2': (COURSE_V2, True), 'v3': (COURSE_V3, True)}[version]
    evs = events(course, ticking)
    write_midi(evs, OUT / f'{NAME}.mid')
    preview(evs, OUT / f'{NAME}-preview.wav')
    print(f'{OUT / NAME}.mid, {len(course)} bars at {BPM} bpm, {len(course) * BAR * 60 / BPM:.0f} s; and its preview')
