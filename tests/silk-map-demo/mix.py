#!/usr/bin/env python3
"""Place the three VO lines on the 11.8 s timeline -> mix.wav (48 kHz stereo)."""
import json
import numpy as np
import soundfile as sf

DUR, SR = 11.8, 24000
n = int(DUR * SR)
mix = np.zeros(n, dtype=np.float64)

STARTS = {"l1": 0.30, "l2": 4.00, "l3": 8.10}
durs = json.load(open("/workspace/map-demo/vo/dur.json"))
for lid, start in STARTS.items():
    vo, sr = sf.read(f"/workspace/map-demo/vo/{lid}.wav", dtype="float64")
    if vo.ndim > 1:
        vo = vo.mean(axis=1)
    # trim leading/trailing silence, keep a little head/tail
    env = np.abs(vo)
    thr = env.max() * 0.02
    idx = np.where(env > thr)[0]
    a, b = max(0, idx[0] - int(0.05 * sr)), min(len(vo), idx[-1] + int(0.12 * sr))
    vo = vo[a:b]
    i0 = int(start * sr)
    i1 = min(n, i0 + len(vo))
    mix[i0:i1] += vo[: i1 - i0] * 0.9

# gentle master: soft-clip the odd peak, normalise to -1.5 dBFS
mix = np.tanh(mix * 1.15) / np.tanh(1.15)
peak = np.abs(mix).max()
if peak > 0:
    mix *= (10 ** (-1.5 / 20)) / peak
sf.write("/workspace/map-demo/mix.wav", np.stack([mix, mix], axis=1), SR, subtype="PCM_16")
print("mix.wav written", DUR, "s")
