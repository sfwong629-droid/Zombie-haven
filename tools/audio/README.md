# Audio packs (3D.504)

The live page can hold at most 512 files, so the ~340 one-note mp3 files in `assets/audio/<folder>/` are also packed:
one `assets/audio/<folder>.pack.mp3` per folder (24 instruments, `kit`, `sfx`) and `assets/audio/packs.json`
(`{folder: {note: [startSeconds, durationSeconds]}}`). `js/sound.js` (`loadBank`) fetches packs.json and one pack per folder,
decodes each once and cuts every note into its own AudioBuffer. If packs.json or a pack is missing it loads the old per-note files,
so the per-note files stay in the repo (they are the source of the packs and the fallback). The live page needs only the packs and packs.json.

## After adding or changing a note
1. Put the mp3 in `assets/audio/<folder>/<note>.mp3` (44.1 kHz mono). For a new instrument also add it to `INST` (and `LEVEL`) in `js/sound.js`; a new sfx goes in `SFXN`.
2. `python3 tools/audio/pack.py <folder>` (or no argument to redo every folder). Needs ffmpeg and numpy.
3. `python3 tools/audio/check.py` (packs against the originals, offsets and correlation) and `node tools/qa/audio_pack_check.js` (in a browser: every sliced buffer against the decoded original).
4. Commit the new pack and packs.json. `tools/build/offline.py` picks them up on its own (it copies all of assets/).

Layout of a pack: 0.1 s of silence, then each note (sorted by name) followed by 0.15 s of silence. Bitrate 112 kbps mono; `kit` and `sfx` 224 kbps
(noisy recordings fall below 0.99 correlation at lower rates). The decoder trims the mp3 encoder delay, so offsets are exact (measured 0.00 ms); the gaps
mean a decoder that does not trim it would still be only about 25 ms late and cannot let a neighbour note in.
