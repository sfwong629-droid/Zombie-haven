#!/usr/bin/env python3
"""V8's sound, made here in code (W306). Owner, 11 Dec, 15:12: "you do it here."

No voices at all (clip rule: no generated voices): Hal speaks only through captions.
Every sound is built from noise and tones, so it is ours and can be changed to the frame.
  studio   : a Channel 6 news sting, studio hum, papers shaking, the bang, the light's buzz
  viewer   : what a phone's mic hears (band-limited, a little crushed), plus the place:
             hospital (fluorescent buzz, the bag's zip ripping, a dead groan, the phone gripped),
             street (rain on the window, the fall, a splash, the phone dropped),
             highway (rain on the windscreen, engine idle, horns, running feet, the slam, the crack)
  all      : a faint TV hiss, so it is one broadcast

  python3 v8_sound.py OUT.wav --hal LEN,BANG --hosp LEN --street LEN,FALL,DROP --hw LEN,SLAM
"""
import sys, math
import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf

SR = 48000
rng = np.random.default_rng(8)
a = sys.argv
def arg(k): return [float(x) for x in a[a.index(k) + 1].split(',')]

def t_(d): return np.arange(int(d * SR)) / SR
def bp(x, lo, hi, o=4): return sosfilt(butter(o, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, o=4): return sosfilt(butter(o, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, o=4): return sosfilt(butter(o, f, 'highpass', fs=SR, output='sos'), x)
def env(n, att, dec):
    e = np.ones(n); A = int(att * SR); D = int(dec * SR)
    if A: e[:A] = np.linspace(0, 1, A)
    if D: e[-D:] *= np.linspace(1, 0, D) ** 2
    return e
def noise(d): return rng.standard_normal(int(d * SR))
def db(x): return 10 ** (x / 20)
def add(bus, x, at, gain_db=0.0):
    i = int(at * SR); x = x[:max(0, len(bus) - i)]
    bus[i:i + len(x)] += x * db(gain_db)

# ---- the pieces ---------------------------------------------------------
def sting():
    """news sting: a bright rising chord, a hit, a tail"""
    d = 1.6; t = t_(d); out = np.zeros_like(t)
    for f, g in ((220, 1), (277.2, .8), (329.6, .8), (440, .6), (554.4, .4)):
        saw = 2 * ((f * t) % 1) - 1
        out += g * lp(saw, 3500) * env(len(t), .02, 1.1)
    hit = lp(noise(d), 180) * np.exp(-t * 9) * 3          # the drum under it
    out = out * .25 + hit
    return out / np.abs(out).max() * .7

def hum(d, f0=60):
    t = t_(d)
    return sum(np.sin(2 * math.pi * f0 * k * t) / k ** 1.5 for k in range(1, 7)) * .5

def room(d): return lp(noise(d), 900) * .25 + hum(d) * .08

def papers(d, shake=1.0):
    """paper shaking in hands: rustle bursts"""
    t = t_(d); x = hp(noise(d), 2500) * .5
    am = (.5 + .5 * np.sin(2 * math.pi * 7.5 * t + 3 * np.sin(2 * math.pi * 1.3 * t))) ** 3
    return x * am * shake

def bang():
    d = 1.4; t = t_(d)
    body = lp(noise(d), 1200) * np.exp(-t * 14) * 1.5
    thump = np.sin(2 * math.pi * (55 + 40 * np.exp(-t * 20)) * t) * np.exp(-t * 6) * 1.2
    tail = lp(noise(d), 400) * np.exp(-t * 3) * .4
    return body + thump + tail

def buzz(d, crackles=()):
    """fluorescent tube: 120 Hz buzz, crackles when it stutters"""
    t = t_(d)
    x = np.sign(np.sin(2 * math.pi * 120 * t)) * .15 + np.sin(2 * math.pi * 240 * t) * .1
    x = bp(x, 100, 3000) * .5
    for c in crackles:
        i = int(c * SR); n = int(.12 * SR)
        x[i:i + n] += hp(noise(.12), 1500)[:len(x[i:i + n])] * (rng.random(n) > .7)[:len(x[i:i + n])] * 1.2
    return x

def zip_rip(d=.9):
    """the bag's zip forced open: fast ratchet clicks rising"""
    t = t_(d); x = np.zeros_like(t)
    k = 0.0
    while k < d:
        i = int(k * SR); n = int(.006 * SR)
        x[i:i + n] += hp(noise(.006), 2000)[:len(x[i:i + n])] * np.exp(-np.arange(len(x[i:i + n])) / SR * 600)
        k += .028 * (1 - .6 * k / d)
    return x * env(len(t), .01, .2) * 1.5

def groan(d=2.0):
    """a dead throat: a low rough growl, no words"""
    t = t_(d); f = 85 + 12 * np.sin(2 * math.pi * .7 * t)
    ph = 2 * math.pi * np.cumsum(f) / SR
    src = (np.sin(ph) + .5 * np.sin(2 * ph) + .3 * np.sin(3 * ph)) * (1 + .6 * rng.standard_normal(len(t)) * .5)
    x = bp(src, 120, 900) * env(len(t), .3, .7) * (.7 + .3 * np.sin(2 * math.pi * 3 * t))
    return x * .9

def rain(d, heavy=1.0, glass=True):
    x = bp(noise(d), 400, 9000) * .25 * heavy
    if glass:                                   # drops hitting the glass
        n = int(d * 60 * heavy)
        for _ in range(n):
            i = rng.integers(0, int(d * SR) - 600)
            x[i:i + 500] += hp(noise(500 / SR), 3000) * np.exp(-np.arange(500) / SR * 900) * rng.uniform(.2, .8)
    return x

def thunder(d=3.0):
    t = t_(d); return lp(noise(d), 120) * env(len(t), .6, 1.5) * 1.6

def thud(d=.6, f=70):
    t = t_(d); return (np.sin(2 * math.pi * f * t) * np.exp(-t * 12) * 1.5 + lp(noise(d), 600) * np.exp(-t * 25))

def splash(d=.8):
    t = t_(d); return bp(noise(d), 800, 7000) * np.exp(-t * 6) * 1.2

def phone_drop(d=.9):
    """the phone hits the floor: knock, clatter, mic crunch, then dead air"""
    t = t_(d); x = thud(d, 160) * 1.2
    for k in (.08, .15, .21):
        i = int(k * SR); x[i:i + 900] += hp(noise(900 / SR), 1500) * np.exp(-np.arange(900) / SR * 200) * .8
    return x

def engine(d):
    t = t_(d); f = 32 + 2 * np.sin(2 * math.pi * .3 * t)
    ph = 2 * math.pi * np.cumsum(f) / SR
    return lp(np.sign(np.sin(ph)) * .4 + np.sin(2 * ph) * .3, 300) * .35

def horn(d=.7, f=420):
    t = t_(d); x = (np.sign(np.sin(2 * math.pi * f * t)) + np.sign(np.sin(2 * math.pi * f * 1.26 * t))) * .25
    return bp(x, 300, 3000) * env(len(t), .01, .1)

def steps(d, rate=4.6, start=0):
    t = t_(d); x = np.zeros_like(t); k = start
    while k < d:
        i = int(k * SR); add(x, thud(.12, 110) * .5 + bp(noise(.12), 500, 4000) * np.exp(-np.arange(int(.12 * SR)) / SR * 40) * .6, k)
        k += 1 / rate * rng.uniform(.9, 1.1)
    return x

def crack(d=.7):
    t = t_(d); x = np.zeros_like(t)
    for _ in range(40):
        i = rng.integers(0, int(.35 * SR)); n = 300
        x[i:i + n] += hp(noise(n / SR), 4000) * np.exp(-np.arange(n) / SR * 2000) * rng.uniform(.3, 1)
    return x * 1.3

def handling(d):
    """a tense hand on the phone: low rumbles"""
    return lp(noise(d), 90) * .5 * (rng.random(int(d * SR)) > .0)

def phone_mic(x):
    """what a phone's mic does: no deep bass, no top, a little crushed"""
    x = bp(x, 160, 7000, 2)
    return np.tanh(x * 1.6) / 1.6

# ---- the shots -----------------------------------------------------------
HAL = arg('--hal'); HOSP = arg('--hosp'); ST = arg('--street'); HW = arg('--hw')
total = HAL[0] + HOSP[0] + ST[0] + HW[0]
bus = np.zeros(int(total * SR) + SR)

# 1. studio
L, BANG = HAL
s = np.zeros(int(L * SR) + 1)
add(s, sting(), 0.0, -3)
add(s, room(L), 0, -14)
add(s, papers(3.3) * env(int(3.3 * SR), .2, .8), 0.3, -32)   # only while he holds them up
add(s, bang(), BANG, 0)
add(s, buzz(L - BANG, (0.05, .35, .7)), BANG, -18)
add(bus, s, 0)
o = L

# 2. hospital, on a phone
L = HOSP[0]; s = np.zeros(int(L * SR) + 1)
add(s, buzz(L, (1.29, 2.5, 4.04)), 0, -14)
add(s, lp(noise(L), 300) * .3, 0, -18)                 # the corridor's air
add(s, zip_rip(1.0), 1.0, -6)
add(s, groan(2.2), 2.4, -8)
add(s, handling(L), 0, -26)
add(bus, phone_mic(s), o); o += L

# 3. street, from the window
L, FALL, DROP = ST; s = np.zeros(int(L * SR) + 1)
add(s, rain(L, 1.0, True), 0, -10)
add(s, thunder(3.0), .3, -12)
add(s, thud(.6, 60), FALL, -6)
add(s, splash(.8), FALL + .35, -10)
add(s, phone_drop(.9), DROP, -2)
s[int((DROP + .25) * SR):] *= .08                       # after the drop: almost nothing
add(bus, phone_mic(s), o); o += L

# 4. highway, from the car
L, SLAM = HW; s = np.zeros(int(L * SR) + 1)
add(s, rain(L, 1.4, True), 0, -9)
add(s, engine(L), 0, -12)
add(s, horn(.8, 410), .5, -16); add(s, horn(.5, 520), 1.6, -18); add(s, horn(1.2, 380), 2.6, -17)
add(s, steps(2.6, 5.0, .2), 0, -12)
add(s, groan(1.6), 2.6, -14)
add(s, thud(.7, 55) * 1.6, SLAM, 0)
add(s, crack(.8), SLAM + .05, -4)
add(bus, phone_mic(s), o)

# 5. the whole broadcast: a faint TV hiss, then level it
bus += hp(noise(len(bus) / SR), 3000) * db(-46)
bus = bus[:int(total * SR)]
bus = bus / max(1e-6, np.abs(bus).max()) * db(-1.5)
st = np.stack([bus, bus], 1)
st[:, 1] = np.roll(st[:, 1], 30)                         # a little width
sf.write(sys.argv[1], st.astype(np.float32), SR, subtype='PCM_16')
print('ok', round(total, 3))
