#!/usr/bin/env python3
"""Finish a Kling phone shot for V8 the same way as every other (W306).

Owner, 11 Dec, 14:55: "you need to maintain consistence of how the video appears in the game".
Each Kling clip is filmed again through phonecam.PhoneCam (uneven frame rate, a frightened
hand, grain, bloom, compression) and aired as a Channel 6 viewer video (broadcast.py).

  python3 v8_finish_kling.py IN.mp4 OUT.mp4 "LOWER THIRD" --t0 S --rec S [--drop S] [--seed N] [--cap t0,t1,text]
"""
import os, sys, subprocess
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from phonecam import PhoneCam
from broadcast import overlay

IN, OUT, LT = sys.argv[1], sys.argv[2], sys.argv[3]
a = sys.argv
opt = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d
T0, REC, DROP, SEED = opt('--t0', 0.0), opt('--rec', 14.0), opt('--drop', -1.0), opt('--seed', 3)
caps = []
for i, x in enumerate(a):
    if x == '--cap':
        p, q, s = a[i + 1].split(',', 2); caps.append((float(p), float(q), s))

cap = cv2.VideoCapture(IN); FPS = cap.get(cv2.CAP_PROP_FPS) or 24
frames = []
while True:
    ok, f = cap.read()
    if not ok: break
    frames.append(cv2.resize(f, (720, 1280)))
N = len(frames); DUR = N / FPS
cam = PhoneCam(SEED, W=720, H=1280)
def world(t): return frames[min(N - 1, max(0, int(t * FPS)))]
drop = DROP if DROP > 0 else None
tmp = OUT + '.part.mp4'
ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '720x1280', '-r', str(FPS),
                       '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
for i in range(N):
    t = i / FPS
    f = cam.film(world, t, drop=drop, dur=DUR, scale=1.04)
    c = next((s for p, q, s in caps if p <= t < q), None)
    ff.stdin.write(overlay(f, t, T0 + t, 'viewer', 'BREAKING NEWS', LT, c, rec0=REC, drop=drop).tobytes())
ff.stdin.close()
if ff.wait() == 0: os.replace(tmp, OUT)
