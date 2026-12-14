#!/usr/bin/env python3
"""Check the packs: decode each pack and each original note with ffmpeg, find every note where packs.json says it is, and report
the start offset error (ms, best lag within +-6 ms), length error (ms) and correlation. Usage: python3 tools/audio/check.py"""
import json, os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from pack import A, SR, decode

packs = json.load(open(os.path.join(A, 'packs.json')))
worst_off = worst_len = 0; worst_cor = 1; bad = []; n = 0
for f, notes in packs.items():
    P = decode(os.path.join(A, f + '.pack.mp3'))
    for name, (st, du) in notes.items():
        o = decode(os.path.join(A, f, name + '.mp3')); a = int(round(st * SR)); L = len(o)
        best = (-1, 0)
        for lag in range(-int(.006 * SR), int(.006 * SR) + 1, 1):
            s = a + lag
            if s < 0 or s + L > len(P): continue
            c = np.dot(P[s:s + L], o) / (np.linalg.norm(P[s:s + L]) * np.linalg.norm(o) + 1e-12)
            if c > best[0]: best = (c, lag)
        c, lag = best; off = abs(lag) / SR * 1000; dl = abs(round(du * SR) - L) / SR * 1000
        rms = np.sqrt(np.mean((P[a:a + L] - o) ** 2)) / (np.sqrt(np.mean(o ** 2)) + 1e-12)
        worst_off = max(worst_off, off); worst_len = max(worst_len, dl); worst_cor = min(worst_cor, c); n += 1
        if off > 5 or c < .99 or dl > 3: bad.append((f, name, round(off, 2), round(float(c), 4), round(dl, 2)))
print(f'{n} notes: max start error {worst_off:.2f} ms, max length error {worst_len:.2f} ms, worst correlation {worst_cor:.4f}')
print('PROBLEMS:' if bad else 'all ok', *bad[:20], sep='\n')
sys.exit(1 if bad else 0)
