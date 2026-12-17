# /// script
# requires-python = ">=3.13,<3.14"
# dependencies = ["numpy", "pedalboard", "soundfile"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
The trailer's whole soundtrack, from the Music switch: the tavern's Cue; then the climb, crossfaded in as
the app changes a Cue (web/src/roleplay/musicEngine.ts: 3 s, both gains in a straight line); then the
ending, crossed into where both play the same bar. Bars and notes are moved to the cut by stretching, the
pitch kept, and the rises and falls drawn by loudness alone. See README.md.

    uv run join.py <join.json> <whole.flac> <alone.flac>

The second is the piece without the Cue, from where it starts to fade in, as loud as it is in the whole.

join.json, its times in seconds:
  cut         when each part of the trailer begins, from the Music switch: the stories, the clip being
              made, the clips, the couples, and the end
  cue         its file, and its bar that the change falls on
  climb       its file, where its bars begin (as heard), and the bar left out of it, as its clips are a
              bar too long for this cut: from that bar's first note to the next bar's
  ending      its file, where its first bar and the couples' begin in it, when it's crossed into (from
              the couples), and the last notes put on the cut: [where it's struck, when, from the couples]
Files are from join.json's folder.
"""
import json, sys
from pathlib import Path
import numpy as np, pedalboard, soundfile

RATE = 48000
# The app's crossfade for a gentle change, and how long before the stories it starts, as the camera pushes in.
FADE, BEFORE = 3, 1
# Where the climb's parts are in its score (arrange.py): the stills, the clip made, the clips, the couples.
WRITTEN, BAR = [0, 9, 12, 39], 3
at = lambda s: int(round(s * RATE))


def read(path):
    audio, rate = soundfile.read(path, dtype='float32', always_2d=True)
    assert rate == RATE, (path, rate)
    return audio.T


def fit(audio, marks, times):
    """The audio from the first mark on, each mark at its time from the first's."""
    speeds = [np.full(at(b) - at(a), (b - a) / (d - c)) for a, b, c, d in zip(marks, marks[1:], times, times[1:])]
    piece = audio[:, at(marks[0]):]
    speed = np.concatenate([*speeds, np.ones(max(0, piece.shape[1] - sum(map(len, speeds))))])[:piece.shape[1]]
    return pedalboard.time_stretch(piece, RATE, stretch_factor=speed, high_quality=True)


def without(audio, since, until):
    """The audio with a stretch cut out, just before one note's attack and on at another's, so no two bars sound at once."""
    n, a, b = at(.012), at(since - .004), at(until - .004)
    over = np.linspace(0, 1, n, dtype=np.float32)
    return np.concatenate([audio[:, :a - n], audio[:, a - n:a] * (1 - over) + audio[:, b - n:b] * over, audio[:, b:]], axis=1)


def course(made, clips, couples):
    """The loudness wanted, (seconds from the change, average dB): the stills soft, a hush, the clips growing to the couples, then down to nothing."""
    part = lambda p: clips + (couples - clips) * p
    return [(0, -17), (1.5, -18), (3.5, -21.5), (made - .45, -20), (made + .55, -35), (clips - .35, -35), (clips + .75, -27),
            (part(.22), -23), (part(.55), -18), (part(.81), -14), (couples - .5, -10.5), (couples + 2.4, -10.5), (couples + 7, -17),
            (couples + 12.7, -20), (couples + 15, -26), (couples + 17.5, -44), (couples + 19.6, -80), (couples + 80, -80)]


def drawn(audio, wanted, until):
    """The audio with each moment's loudness (over 2 s) taken to the one wanted, by 14 dB at the most either way of its level up to `until`."""
    step = RATE // 10
    power = np.array([np.mean(audio[:, i:i + step] ** 2) for i in range(0, audio.shape[1], step)])
    own = np.array([10 * np.log10(np.mean(power[max(0, i - 10):i + 11]) + 1e-9) for i in range(len(power))])
    t = np.arange(len(power)) / 10
    want = np.interp(t, *zip(*wanted))
    gain = want - own
    level = np.median(gain[t < until])
    gain = np.where(want < -45, np.minimum(gain, level), level + np.clip(gain - level, -14, 14))
    gain = np.convolve(np.pad(gain, 2, 'edge'), np.ones(5) / 5, 'valid')
    return audio * 10 ** (np.interp(np.arange(audio.shape[1]) / RATE, t, gain) / 20)


def main(path, to, alone):
    path = Path(path).resolve()
    asked = json.loads(path.read_text())
    stories, *rest, end = asked['cut']
    change = stories - BEFORE
    made, clips, couples = (when - change for when in rest)

    cue = read(path.parent / asked['cue']['file'])
    cue = cue[:, at(asked['cue']['bar'] - change):at(asked['cue']['bar'] + FADE)]
    t = np.arange(cue.shape[1]) / RATE
    # Held back under the screens as it grows, then the app's fade.
    cue = cue * 10 ** (np.interp(t, [0, 12, change], [-4, -8, -11]) / 20) * np.interp(t, [change, change + FADE], [1, 0])
    cue[:, :at(.3)] *= np.linspace(0, 1, at(.3))

    climb = asked['climb']
    since, until = climb['leave_out']
    bars = [b if b < since else b - (until - since) for b in climb['bars'] if not since + .5 < b < until - .5]
    marks = [min(bars, key=lambda b: abs(b - w)) for w in [*WRITTEN[:3], WRITTEN[3] - BAR]]
    track = fit(without(read(path.parent / climb['file']), since, until), marks, [0, made, clips, couples])

    ending = asked['ending']
    first, arrives = ending['bars']
    lead = 4 * BAR  # the bars it has before the couples
    last = fit(read(path.parent / ending['file']), [first, arrives, *(n for n, _ in ending['notes'])], [couples - lead, couples, *(couples + w for _, w in ending['notes'])])
    since, until = ending['over']
    last = last[:, at(since + lead):]
    a, n = at(couples + since), at(until - since)
    loud = lambda y: np.sqrt(np.mean(y ** 2) + 1e-9)
    last = last * loud(track[:, a:a + n]) / loud(last[:, :n])
    over = np.linspace(0, np.pi / 2, n)
    track = np.concatenate([track[:, :a], track[:, a:a + n] * np.cos(over) + last[:, :n] * np.sin(over), last[:, n:]], axis=1)

    track = drawn(track, course(made, clips, couples), couples + 5)[:, :at(end - change)]
    track[:, :at(FADE)] *= np.linspace(0, 1, at(FADE))
    whole = np.zeros((2, at(end)), np.float32)
    whole[:, :cue.shape[1]] += cue
    whole[:, at(change):at(change) + track.shape[1]] += track
    level = min(1, .89 / np.abs(whole).max())
    soundfile.write(to, (whole * level).T, RATE)
    soundfile.write(alone, (track * level).T, RATE)
    print(f'{to}: {whole.shape[1] / RATE:.1f} s; {alone}: {track.shape[1] / RATE:.1f} s, from {change:.2f} s')


if __name__ == '__main__':
    main(*sys.argv[1:])
