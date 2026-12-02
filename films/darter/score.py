import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'core', 'audio'))
import numpy as np, soundfile as sf
import sampler as S

DUR = 10.0
BEAT = 60 / 72  # 0.8333 s

# (time, instrument, pitch, dur, velocity, pan) — key of C, beat-aligned:
# b1 title | b3 abdomen | b5 thorax | b6 head | b7 wings | SILENCE | b9 legs | b10 label | b12 resolve
events = [
    (0.000, 'piano', 'E4', 1.8, .50, -.25),
    (1 * BEAT, 'piano', 'G3', 2.0, .45, -.05),
    (2 * BEAT, 'piano', 'C4', 2.2, .50, .15),
    (3 * BEAT, 'piano', 'A3', 2.0, .42, -.10),
    (4 * BEAT, 'piano', 'E4', 2.0, .48, .30),
    (5 * BEAT, 'kalimba', 'G4', 1.6, .45, .40),
    (5.5 * BEAT, 'piano', 'D4', 1.6, .32, -.20),
    # brush lifted: 5.0–6.6 is silence
    (8 * BEAT, 'piano', 'C4', 2.0, .50, .00),
    (9 * BEAT, 'kalimba', 'E5', 1.6, .42, .30),
    (10 * BEAT, 'piano', 'G3', 2.0, .40, -.20),
    (11 * BEAT, 'piano', 'C3', 3.2, .50, -.30),
    (11 * BEAT, 'piano', 'G3', 3.2, .42, .10),
    (11 * BEAT, 'kalimba', 'C5', 3.2, .30, .35),
]

S.seed(11)
mix = S.render(events, DUR)
peak = np.max(np.abs(mix))
if peak > 0: mix = mix / peak * 0.85
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'music', 'score.wav')
sf.write(out, mix, S.SR)
print('wrote', out, mix.shape, S.SR)
