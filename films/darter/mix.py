# score + narration + synthesized ambience -> mix.wav (48k stereo)  [DUR = 10]
# usage: .venv/bin/python mix.py [out.wav]
import json, re, os, sys, numpy as np, soundfile as sf
OUTWAV = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else None
os.chdir(os.path.dirname(os.path.abspath(__file__)))
from scipy.signal import butter, sosfilt, resample_poly, fftconvolve

SR = 48000; DUR = 10; N = int(DUR * SR)
rng = np.random.default_rng(11)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def noise(n): return rng.standard_normal(n)
def pink(n):
    w = np.fft.rfft(noise(n)); f = np.arange(len(w)); f[0] = 1
    return np.fft.irfft(w / np.sqrt(f), n) * 20
def norm(x, p=1.0): return x / (np.abs(x).max() + 1e-9) * p
def st(x, pan=0.0):
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    return np.stack([x * l * 1.414, x * r * 1.414], 1)
def env(n, a, r):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / max(r, 1e-4))
def fade(x, fi, fo):
    n = len(x); e = np.ones(n); a = int(fi * SR); b = int(fo * SR)
    if a: e[:a] = np.linspace(0, 1, a) ** 1.5
    if b: e[-b:] = np.minimum(e[-b:], np.linspace(1, 0, b) ** 1.5)
    return x * (e[:, None] if x.ndim == 2 else e)
def dbfs(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
IRn = int(1.8 * SR); IR = np.stack([noise(IRn), noise(IRn)], 1) * np.exp(-np.arange(IRn) / SR * 3.2)[:, None]
IR = np.stack([lp(IR[:, 0], 5000), lp(IR[:, 1], 5000)], 1); IR /= np.sqrt((IR ** 2).sum(0))
def verb(x2, wet=.3):
    y = np.stack([fftconvolve(x2[:, 0], IR[:, 0])[:len(x2)], fftconvolve(x2[:, 1], IR[:, 1])[:len(x2)]], 1)
    return x2 * (1 - wet) + y * wet

sfx = np.zeros((N, 2))
def put(buf, t, x):
    i = int(t * SR); j = min(N, i + len(x))
    if j > i: buf[i:j] += x[:j - i]

# ---- brush: rustle on paper for each paint-in group ----
def brush(d, g, pan0=-.5, pan1=.5):
    n = int(d * SR); p = np.arange(n) / n
    x = bp(noise(n), 1500, 7000) * (.6 + .4 * np.abs(np.sin(np.arange(n) / SR * 2 * np.pi * 9)))
    x += bp(pink(n), 300, 1500) * .5
    e = np.sin(np.pi * p) ** .8
    pan = pan0 + (pan1 - pan0) * p
    y = norm(x * e, .5) * g
    return np.stack([y * np.cos((pan + 1) * np.pi / 4) * 1.414, y * np.sin((pan + 1) * np.pi / 4) * 1.414], 1)
# ---- pen scratch for handwriting ----
def pen(d, g, pan=0.0):
    n = int(d * SR)
    x = bp(noise(n), 2500, 8000) * (.5 + .5 * np.abs(np.sin(np.arange(n) / SR * 2 * np.pi * 21)))
    e = np.sin(np.pi * np.arange(n) / n) ** .6
    return st(norm(x * e, .45) * g, pan)
put(sfx, 0.0, pen(1.0, .30, -.4))
put(sfx, 0.6, brush(1.8, .30, -.7, -.3))
put(sfx, 1.0, brush(1.6, .42, -.3, .3))
put(sfx, 2.667, brush(.9, .36, .1, .35))
put(sfx, 3.5, brush(.7, .30, .3, .45))
put(sfx, 5.0, brush(1.6, .42, .2, .6))
put(sfx, 6.667, brush(.8, .26, 0, .2))
put(sfx, 7.5, pen(.7, .28, -.2))
put(sfx, 8.2, pen(.8, .24, -.2))
# ---- summer field bed: warm air + faint crickets, dipping into the silence ----
def bed(d, g):
    n = int(d * SR); t = np.arange(n) / SR
    gust = .6 + .4 * np.sin(2 * np.pi * .16 * t + 1) * np.sin(2 * np.pi * .07 * t)
    air = lp(pink(n), 500) * gust
    imp = (rng.random(n) < 8 / SR) * rng.uniform(-1, 1, n)
    crick = bp(np.convolve(imp, np.exp(-np.arange(400) / 90), 'same'), 4200, 6200) * .8
    x = norm(air, .5) + norm(crick, .18)
    dip = 1 - .9 * np.sin(np.pi * np.clip((t - 4.9) / 1.8, 0, 1)) ** 2
    return np.stack([x, np.roll(x, 700)], 1) * (g * dip)[:, None]
put(sfx, 0.0, fade(bed(10, .30), .8, .8))

# ---- score ----
mus, sr = sf.read('music/score.wav'); assert sr == SR
mus = mus[:N]; mus = np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = fade(mus, 0, 1.0)

# ---- narration: compression + placement ----
dur = json.load(open('voices/dur.json'))
vo_times = [(m[0], float(m[1])) for m in re.findall(r"\['(v\d\d)', ([\d.]+),", open('scene.js').read())]
vo = np.zeros(N); duck = np.zeros(N)
def compress(x, thr=-24, ratio=3.0):
    e = np.sqrt(np.maximum(lp(x ** 2, 30), 0) + 1e-10); lv = 20 * np.log10(e)
    gdb = np.where(lv > thr, (thr - lv) * (1 - 1 / ratio), 0); return x * 10 ** (gdb / 20)
for vid, t0 in vo_times:
    x, vsr = sf.read(f'voices/{vid}.wav')
    x = resample_poly(x, SR, vsr); x = hp(x, 90); x = compress(x)
    i = int(t0 * SR); j = min(N, i + len(x)); vo[i:j] += x[:j - i]
    a = max(0, i - int(.25 * SR)); b = min(N, j + int(.4 * SR)); duck[a:b] = 1
duck = lp(np.convolve(duck, np.ones(int(.3 * SR)) / int(.3 * SR), 'same'), 5)
act = duck > .5
mus_db = dbfs(mus[act]); vo_db = dbfs(vo[act])
from scipy.ndimage import maximum_filter1d
def limit(x, ceil):  # peak limiter with 5ms look-ahead
    pk = maximum_filter1d(np.abs(x), int(.005 * SR)); g = np.minimum(1, ceil / (pk + 1e-9))
    g = np.minimum.reduce([g, np.roll(g, int(.0025 * SR))]); g = lp(g, 200); return x * np.clip(g, 0, 1)
speech = np.abs(vo) > 10 ** (-40 / 20) * np.abs(vo).max()
vr = np.sqrt(np.mean(vo[np.convolve(speech, np.ones(2400), 'same') > 0] ** 2))
vo = limit(vo, vr * 10 ** (11 / 20))
vo_db = dbfs(vo[act])
vo *= 10 ** ((mus_db + 8 - vo_db) / 20)       # narration about 8 dB above the score
mus *= (1 - .38 * duck)[:, None]               # score ducks about 4 dB under speech
vo2 = verb(st(vo), .06)
mix = mus + vo2 + sfx
pk = lambda x: round(20 * np.log10(np.abs(x).max() + 1e-12), 1); print('peaks mus', pk(mus), 'vo', pk(vo2), 'sfx', pk(sfx)); print('music', round(dbfs(mus), 1), 'vo(active)', round(dbfs(vo2[act]), 1), 'sfx', round(dbfs(sfx), 1), 'peak', round(20 * np.log10(np.abs(mix).max()), 1))
mix = mix / np.abs(mix).max() * .89
sf.write(OUTWAV or 'mix.wav', mix.astype(np.float32), SR, subtype='FLOAT')
