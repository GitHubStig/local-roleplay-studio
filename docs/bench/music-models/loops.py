# /// script
# requires-python = ">=3.14,<3.15"
# dependencies = ["librosa", "soundfile", "numpy"]
# ///
"""
Finds tracks stuck in a loop, in out/tempo/ (tempo.py's): how alike a track's sound (its mel spectrum)
is to itself 1-12 s later, over 6 s windows, and for how many seconds it's nearly the same. See README.md.

    uv run loops.py
"""
import glob, os
from pathlib import Path
import librosa, numpy as np
D=str(Path(__file__).parent/'out'/'tempo')+'/'
for f in sorted(glob.glob(D+'*.flac')):
    y,sr=librosa.load(f,sr=22050); hop=1024; fps=sr/hop
    m=librosa.power_to_db(librosa.feature.melspectrogram(y=y,sr=sr,hop_length=hop,n_mels=64),ref=np.max,top_db=60)
    X=m-m.mean(1,keepdims=True); X=X/(np.linalg.norm(X,axis=0,keepdims=True)+1e-6)
    n=X.shape[1]; best=[]
    W=int(6*fps)
    run=np.zeros(n)
    for lag in range(int(1*fps),int(12*fps)):
        s=(X[:,:-lag]*X[:,lag:]).sum(0)
        c=np.convolve(s,np.ones(W)/W,'valid')
        best.append((c.max(),lag/fps,c.argmax()/fps)); 
        run[:len(c)]=np.maximum(run[:len(c)],c)
    b=max(best); 
    print(f'{os.path.basename(f):26} most alike {b[0]:.2f} at lag {b[1]:4.1f}s from {b[2]:4.1f}s | looping (>.75) {(run>.75).sum()/fps:4.0f}s  (>.65) {(run>.65).sum()/fps:4.0f}s | ', ' '.join(f'{run[int(t*fps)]:.2f}' for t in range(0,50,5)))
