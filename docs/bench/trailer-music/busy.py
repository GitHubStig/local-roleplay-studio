# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = ["numpy"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""busy.py files...: note onsets a second in each 9 s (spectral flux peaks), to see whether a piece gets busier."""
import subprocess, sys
import numpy as np
SR, N, HOP = 22050, 1024, 512
for path in sys.argv[1:]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    frames = np.lib.stride_tricks.sliding_window_view(x, N)[::HOP] * np.hanning(N)
    mag = np.log1p(np.abs(np.fft.rfft(frames, axis=1)) * 10)
    flux = np.maximum(np.diff(mag, axis=0), 0).sum(axis=1)
    flux = (flux - np.convolve(flux, np.ones(43) / 43, 'same'))  # above a 1 s running mean
    thr = np.std(flux) * 0.8
    peaks = [i for i in range(1, len(flux) - 1) if flux[i] > thr and flux[i] >= flux[i - 1] and flux[i] > flux[i + 1]]
    t = np.array(peaks) * HOP / SR
    rates = [np.sum((t >= s) & (t < s + 9)) / 9 for s in range(0, 90, 9)]
    print(f'{path.split("/")[-1]:20s} ' + ' '.join(f'{r:4.1f}' for r in rates))
