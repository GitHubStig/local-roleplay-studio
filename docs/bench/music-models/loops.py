# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = ["librosa", "soundfile", "numpy"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""
Screens tracks before anyone listens: is one stuck in a loop, cut flat at its peaks, or short? See
README.md, "Screening tracks for loops".

    uv run loops.py <file or folder>...

A track is stuck while both its sound (mel spectrum) and its notes (chroma) are nearly the same 1-12 s
later, for a long stretch on end. Against the owner's verdicts (2026-12-15): the four they called
stuck stay so for 28-46 s, eleven others for 0-11 s. So 25 s or more is `STUCK`, 15-25 s `listen`.
"""
import io, subprocess, sys
from pathlib import Path
import librosa, numpy as np, soundfile

RATE, HOP, ALIKE = 22050, 1024, 0.75
FPS = RATE / HOP


def load(path):
    wav = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'wav', '-c:a', 'pcm_f32le', '-'], capture_output=True, check=True).stdout
    return soundfile.read(io.BytesIO(wav), dtype='float32', always_2d=True)


def repeats(features):
    """Each moment's likeness to the most alike one 1-12 s later, over 6 s."""
    x = features - features.mean(axis=1, keepdims=True)
    x = x / (np.linalg.norm(x, axis=0, keepdims=True) + 1e-6)
    window, best = int(6 * FPS), np.zeros(x.shape[1])
    for lag in range(int(FPS), int(12 * FPS)):
        alike = np.convolve((x[:, :-lag] * x[:, lag:]).sum(axis=0), np.ones(window) / window, 'valid') if x.shape[1] - lag >= window else np.zeros(0)
        best[:len(alike)] = np.maximum(best[:len(alike)], alike)
    return best


def longest(stuck, gap=2):
    """The longest stretch on end, in seconds, passing over breaks of up to `gap`."""
    most = run = missed = 0
    for now in stuck:
        if now:
            run, missed = run + 1 + missed, 0
            most = max(most, run)
        elif run:
            missed += 1
            if missed > gap * FPS:
                run = missed = 0
    return most / FPS


def screen(path):
    audio, rate = load(path)
    mono = librosa.resample(audio.mean(axis=1), orig_sr=rate, target_sr=RATE)
    mel = librosa.power_to_db(librosa.feature.melspectrogram(y=mono, sr=RATE, hop_length=HOP, n_mels=64), ref=np.max, top_db=60)
    chroma = librosa.feature.chroma_cqt(y=librosa.effects.harmonic(mono), sr=RATE, hop_length=HOP)
    stretch = longest((repeats(mel) > ALIKE) & (repeats(chroma) > ALIKE))
    flat = 0
    for channel in audio.T:
        edges = np.diff(np.concatenate([[0], (np.abs(channel) >= 0.9999).astype(int), [0]]))
        flat += int(((np.where(edges == -1)[0] - np.where(edges == 1)[0]) >= 3).sum())
    return dict(repeats=round(stretch), loop='STUCK' if stretch >= 25 else 'listen' if stretch >= 15 else 'fine', cut_peaks=flat, seconds=round(len(audio) / rate, 1))


if __name__ == '__main__':
    files = [f for a in map(Path, sys.argv[1:]) for f in (sorted([*a.glob('*.flac'), *a.glob('*.m4a')]) if a.is_dir() else [a])]
    for f in files:
        r = screen(f)
        print(f'{f.name:32} {r["loop"]:6} {r["repeats"]:3} s repeating  {r["cut_peaks"]:4} cut peaks  {r["seconds"]} s', flush=True)
