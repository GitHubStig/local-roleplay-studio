# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = ["numpy"]
# [tool.uv]
# python-preference = "only-managed"
# ///
"""curve.py files...: loudness (RMS dB) of each 3 s, as numbers and a bar, to see the build and the break."""
import subprocess, sys
import numpy as np
SR = 8000
for path in sys.argv[1:]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    w = 3 * SR
    db = [20 * np.log10(np.sqrt(np.mean(x[i:i + w] ** 2)) + 1e-9) for i in range(0, len(x) - w + 1, w)]
    bars = ' '.join(f'{d:4.0f}' for d in db)
    print(f'{path.split("/")[-1]:22s} {len(x)/SR:4.0f}s  {bars}')
