#!/usr/bin/env python3
"""Pack the per-note mp3 files in assets/audio/<folder>/ into one mp3 per folder (assets/audio/<folder>.pack.mp3)
and write assets/audio/packs.json: {folder: {note: [startSeconds, durationSeconds]}}.
Why: the live page can hold 512 files; ~340 one-note files became ~27. See tools/audio/README.md.
Usage: python3 tools/audio/pack.py [folder ...]   (no names = every folder)   ffmpeg is needed."""
import json, os, subprocess, sys
import numpy as np

R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
A = os.path.join(R, 'assets', 'audio')
SR = 44100
LEAD = 0.1      # silence before the first note (the mp3 encoder's start-up)
GAP = 0.15      # silence between notes (so a decoder that does not trim the encoder delay still cannot bleed a neighbour in)
BITRATE = os.environ.get('ZH_PACK_BITRATE', '112k')
BITRATE_FOR = {'amb': '160k', 'sfx': '224k', 'kit': '224k'}   # noisy recordings (gunshots, shakers) need more bits to stay above 0.99 correlation


def decode(path):
    """a note as float32 mono PCM at 44.1 kHz, decoded by ffmpeg (what a browser's decoder gives, give or take the delay trim)"""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<f4')


def pack(folder):
    d = os.path.join(A, folder)
    names = sorted(f[:-4] for f in os.listdir(d) if f.endswith('.mp3'))
    parts, table, pos = [np.zeros(int(LEAD * SR), '<f4')], {}, int(LEAD * SR)
    for n in names:
        pcm = decode(os.path.join(d, n + '.mp3'))
        table[n] = [round(pos / SR, 5), round(len(pcm) / SR, 5), pos, len(pcm)]
        parts.append(pcm); parts.append(np.zeros(int(GAP * SR), '<f4')); pos += len(pcm) + int(GAP * SR)
    pcm = np.concatenate(parts)
    out = os.path.join(A, folder + '.pack.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', BITRATE_FOR.get(folder, BITRATE), out], input=pcm.tobytes(), check=True)
    return {n: v[:2] for n, v in table.items()}


def main():
    pj = os.path.join(A, 'packs.json')
    cur = json.load(open(pj)) if os.path.exists(pj) else {}
    want = sys.argv[1:] or sorted(x for x in os.listdir(A) if os.path.isdir(os.path.join(A, x)))
    for f in want:
        cur[f] = pack(f)
        print(f, len(cur[f]), 'notes', os.path.getsize(os.path.join(A, f + '.pack.mp3')) // 1024, 'KB')
    json.dump(dict(sorted(cur.items())), open(pj, 'w'), separators=(',', ':'))


if __name__ == '__main__':
    main()
